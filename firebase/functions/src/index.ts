/**
 * Booking API — Cloud Functions for Firebase (2nd gen), region europe-central2 (Warsaw),
 * the closest Google Cloud region to Chișinău.
 *
 * POST https://europe-central2-<project>.cloudfunctions.net/booking
 *
 * Flow: CORS -> per-IP request limit -> honeypot -> validate -> Turnstile (optional)
 *       -> one transaction: duplicate check + per-IP booking limit + save -> notify (Telegram / Email / SMS).
 * Limits are in rate-limit.ts (5 requests / 10 min and 5 bookings / hour per IP).
 */
import { createHash } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { DocumentReference, FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { defineSecret, defineString } from 'firebase-functions/params';
import { onRequest } from 'firebase-functions/v2/https';
import { BookingRequest, BookingResponse, validateBooking } from '../../../shared/booking';
import { NotifyConfig, sendNotifications } from '../../../server/notify';
import { LimitName, RateDoc, Window, WindowCheck, checkWindow, clientIp, expiryFor } from './rate-limit';
import { sendSmtp } from './smtp';

initializeApp();
const db = getFirestore();

/**
 * All channel credentials in ONE secret (JSON), so channels can be switched on/off
 * without redeploying code. See README §3. Use "{}" to disable all channels.
 */
const NOTIFY_CONFIG = defineSecret('BOOKING_NOTIFY_CONFIG');

/** Exact origins allowed to call the API (comma-separated). */
const ALLOWED_ORIGINS = defineString('ALLOWED_ORIGINS', {
  default:
    'https://raimondaconsulting.com,https://www.raimondaconsulting.com,' +
    'https://raimonda-site.pages.dev,http://localhost:4200,http://localhost:8788',
});
/** Host suffix for Cloudflare Pages preview deployments, e.g. "abc123.raimonda-site.pages.dev". */
const PREVIEW_HOST_SUFFIX = defineString('PREVIEW_HOST_SUFFIX', { default: '.raimonda-site.pages.dev' });

const GENERIC_ERROR = 'Не удалось отправить заявку. Попробуйте ещё раз.';

export const booking = onRequest(
  {
    region: 'europe-central2',
    secrets: [NOTIFY_CONFIG],
    memory: '256MiB',
    timeoutSeconds: 30,
    maxInstances: 3,
    concurrency: 20,
  },
  async (req, res) => {
    // ---- CORS ----
    const origin = req.get('Origin') ?? '';
    const allowed = isAllowedOrigin(origin);
    if (allowed) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Vary', 'Origin');
      res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      res.set('Access-Control-Max-Age', '86400');
    }
    res.set('Cache-Control', 'no-store');

    if (req.method === 'OPTIONS') {
      res.status(allowed ? 204 : 403).end();
      return;
    }
    const send = (status: number, body: BookingResponse) => res.status(status).json(body);

    if (req.method !== 'POST') {
      res.set('Allow', 'POST').status(405).end();
      return;
    }
    if (!allowed) return void send(403, { success: false, error: 'Forbidden' });

    const body = (typeof req.body === 'object' && req.body ? req.body : {}) as Partial<BookingRequest>;
    if (JSON.stringify(body).length > 10_000) return void send(413, { success: false, error: 'Payload too large' });

    let config: NotifyConfig = {};
    try {
      config = JSON.parse(NOTIFY_CONFIG.value() || '{}');
    } catch {
      logger.error('BOOKING_NOTIFY_CONFIG is not valid JSON');
    }

    // Not req.ip: that is the first X-Forwarded-For entry, which the client controls. See clientIp().
    const ip = clientIp(req.get('X-Forwarded-For'));
    const ipHash = createHash('sha256').update((ip || 'unknown') + (config.IP_SALT ?? 'raimonda')).digest('hex');
    const rateRef = db.collection('rateLimits').doc(ipHash);
    const tooMany = (retryAfterSec: number) => {
      res.set('Retry-After', String(retryAfterSec));
      send(429, { success: false, error: 'Слишком много заявок. Попробуйте позже.' });
    };

    // Every POST counts (valid or not, honeypot included), so junk floods are cut off early.
    try {
      const attempt = await hitAttempts(rateRef, Date.now());
      if (!attempt.allowed) return void tooMany(attempt.retryAfterSec);
    } catch (e) {
      // Fail open: a Firestore hiccup must not block real clients. Bookings are still limited below.
      logger.warn('attempt rate limit check failed', e);
    }

    // Honeypot: pretend success so bots don't retry.
    if (body.website) return void send(200, { success: true });

    const errors = validateBooking(body);
    if (errors) {
      return void send(422, { success: false, error: 'Проверьте правильность заполнения формы.', errors });
    }
    const b = body as BookingRequest;

    if (config.TURNSTILE_SECRET_KEY) {
      const ok = await verifyTurnstile(config.TURNSTILE_SECRET_KEY, b.turnstile_token ?? '', ip);
      if (!ok) {
        return void send(403, {
          success: false,
          error: 'Проверка безопасности не пройдена. Обновите страницу и попробуйте ещё раз.',
        });
      }
    }

    const ref = db.collection('bookings').doc(b.id);

    try {
      // One transaction: the duplicate check, the per-IP booking limit and the write can't race.
      const outcome = await db.runTransaction(async (tx) => {
        const [existing, rate] = await Promise.all([tx.get(ref), tx.get(rateRef)]);
        // Idempotency: retries / double clicks with the same id don't create or notify twice.
        if (existing.exists) return { kind: 'duplicate' as const };

        const doc = (rate.data() ?? {}) as RateDoc;
        const check = checkWindow(doc.bookings, 'bookings', Date.now());
        if (!check.allowed) return { kind: 'limited' as const, retryAfterSec: check.retryAfterSec };
        tx.set(rateRef, rateUpdate(doc, 'bookings', check.next), { merge: true });

        tx.create(ref, {
          name: b.name.trim(),
          email: b.email.trim().toLowerCase(),
          phone: b.phone.trim(),
          preferredAt: Timestamp.fromDate(new Date(b.preferred_at)),
          preferredAtLocal: b.preferred_at,
          timezone: b.timezone,
          priceEur: b.price_eur,
          priceConsent: true,
          status: 'new',
          notifyStatus: 'pending',
          ipHash,
          userAgent: (req.get('User-Agent') ?? '').slice(0, 300),
          origin,
          createdAt: FieldValue.serverTimestamp(),
        });
        return { kind: 'created' as const };
      });
      if (outcome.kind === 'duplicate') return void send(200, { success: true });
      if (outcome.kind === 'limited') return void tooMany(outcome.retryAfterSec);
    } catch (e: unknown) {
      // 6 = ALREADY_EXISTS (concurrent duplicate) -> treat as success.
      if ((e as { code?: number }).code === 6) return void send(200, { success: true });
      logger.error('Firestore write failed', e);
      return void send(500, { success: false, error: GENERIC_ERROR });
    }

    // Booking is saved. Notify before responding (CPU is throttled after the response on Cloud Run).
    const results = await sendNotifications(config, b, sendSmtp);
    results.filter((r) => !r.ok).forEach((r) => logger.error(`notify ${r.channel} failed`, r.error));
    const summary = results.map((r) => `${r.channel}:${r.ok ? 'ok' : 'fail'}`).join(',') || 'none';
    await ref.update({ notifyStatus: summary }).catch((e) => logger.warn('notifyStatus update failed', e));

    send(200, { success: true });
  },
);

/** Counts one request against the "attempts" window. A blocked request is only read, not written. */
async function hitAttempts(rateRef: DocumentReference, now: number): Promise<WindowCheck> {
  return db.runTransaction(async (tx) => {
    const doc = ((await tx.get(rateRef)).data() ?? {}) as RateDoc;
    const check = checkWindow(doc.attempts, 'attempts', now);
    if (check.allowed) tx.set(rateRef, rateUpdate(doc, 'attempts', check.next), { merge: true });
    return check;
  });
}

/** Fields to merge into rateLimits/{ipHash}: the new counter and when the document may be deleted (TTL). */
function rateUpdate(doc: RateDoc, name: LimitName, next: Window) {
  return { [name]: next, expireAt: Timestamp.fromMillis(expiryFor({ ...doc, [name]: next })) };
}

function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  const list = ALLOWED_ORIGINS.value().split(',').map((s) => s.trim()).filter(Boolean);
  if (list.includes(origin)) return true;
  try {
    const u = new URL(origin);
    const suffix = PREVIEW_HOST_SUFFIX.value();
    return u.protocol === 'https:' && !!suffix && u.hostname.endsWith(suffix);
  } catch {
    return false;
  }
}

async function verifyTurnstile(secret: string, token: string, ip: string): Promise<boolean> {
  if (!token) return false;
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const data = (await res.json()) as { success: boolean };
  return data.success === true;
}
