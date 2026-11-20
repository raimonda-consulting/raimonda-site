/**
 * Booking API — Cloud Functions for Firebase (2nd gen), region europe-central2 (Warsaw),
 * the closest Google Cloud region to Chișinău.
 *
 * POST https://europe-central2-<project>.cloudfunctions.net/booking
 *
 * Flow: CORS -> validate -> spam checks -> Firestore (idempotent by id) -> notify (Telegram / Email / SMS).
 */
import { createHash } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { defineSecret, defineString } from 'firebase-functions/params';
import { onRequest } from 'firebase-functions/v2/https';
import { BookingRequest, BookingResponse, validateBooking } from '../../../shared/booking';
import { NotifyConfig, sendNotifications } from '../../../server/notify';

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

const MAX_PER_IP_PER_HOUR = 5;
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

    // Honeypot: pretend success so bots don't retry.
    if (body.website) return void send(200, { success: true });

    const errors = validateBooking(body);
    if (errors) {
      return void send(422, { success: false, error: 'Проверьте правильность заполнения формы.', errors });
    }
    const b = body as BookingRequest;

    let config: NotifyConfig = {};
    try {
      config = JSON.parse(NOTIFY_CONFIG.value() || '{}');
    } catch {
      logger.error('BOOKING_NOTIFY_CONFIG is not valid JSON');
    }

    const ip = (req.get('X-Forwarded-For') ?? '').split(',')[0].trim() || req.ip || '';

    if (config.TURNSTILE_SECRET_KEY) {
      const ok = await verifyTurnstile(config.TURNSTILE_SECRET_KEY, b.turnstile_token ?? '', ip);
      if (!ok) {
        return void send(403, {
          success: false,
          error: 'Проверка безопасности не пройдена. Обновите страницу и попробуйте ещё раз.',
        });
      }
    }

    const ipHash = ip ? createHash('sha256').update(ip + (config.IP_SALT ?? 'raimonda')).digest('hex') : null;
    const ref = db.collection('bookings').doc(b.id);

    try {
      // Idempotency: retries / double clicks with the same id don't create or notify twice.
      if ((await ref.get()).exists) return void send(200, { success: true });

      if (ipHash) {
        const since = Timestamp.fromMillis(Date.now() - 3600_000);
        const recent = await db.collection('bookings')
          .where('ipHash', '==', ipHash).where('createdAt', '>', since)
          .count().get();
        if (recent.data().count >= MAX_PER_IP_PER_HOUR) {
          return void send(429, { success: false, error: 'Слишком много заявок. Попробуйте позже.' });
        }
      }

      await ref.create({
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
    } catch (e: unknown) {
      // 6 = ALREADY_EXISTS (concurrent duplicate) -> treat as success.
      if ((e as { code?: number }).code === 6) return void send(200, { success: true });
      logger.error('Firestore write failed', e);
      return void send(500, { success: false, error: GENERIC_ERROR });
    }

    // Booking is saved. Notify before responding (CPU is throttled after the response on Cloud Run).
    const results = await sendNotifications(config, b);
    results.filter((r) => !r.ok).forEach((r) => logger.error(`notify ${r.channel} failed`, r.error));
    const summary = results.map((r) => `${r.channel}:${r.ok ? 'ok' : 'fail'}`).join(',') || 'none';
    await ref.update({ notifyStatus: summary }).catch((e) => logger.warn('notifyStatus update failed', e));

    send(200, { success: true });
  },
);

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
