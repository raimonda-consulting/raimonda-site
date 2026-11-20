/**
 * Booking contract + validation shared by the Angular form and the
 * Cloudflare Pages Function (functions/api/booking.ts).
 * Rules and messages match the original Lovable site.
 */

export const PRICE_EUR = 50;
export const TIMEZONE = 'Europe/Chisinau';

export interface BookingRequest {
  /** Client-generated UUID; makes retries/double-clicks idempotent. */
  id: string;
  name: string;
  email: string;
  phone: string;
  /** ISO 8601 with offset, e.g. 2026-12-01T15:00:00+02:00 */
  preferred_at: string;
  timezone: typeof TIMEZONE;
  price_eur: typeof PRICE_EUR;
  price_consent: true;
  /** Honeypot. Must be empty. */
  website?: string;
  /** Cloudflare Turnstile token (only when Turnstile is enabled). */
  turnstile_token?: string;
}

export interface BookingResponse {
  success: boolean;
  error?: string;
  errors?: Partial<Record<keyof BookingRequest, string>>;
}

export const MSG = {
  nameRequired: 'Укажите имя',
  nameMax: 'Не более 100 символов',
  namePattern: 'Укажите имя без цифр и специальных символов',
  email: 'Укажите корректный email',
  phoneRequired: 'Укажите номер телефона',
  phonePattern: 'Укажите корректный номер телефона',
  phoneDigits: 'От 7 до 15 цифр',
  futureDate: 'Выберите будущую дату и время',
  consent: 'Подтвердите ознакомление со стоимостью',
} as const;

const NAME_RE = /^[\p{L}\p{M}\s.'’-]+$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s()-]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_OFFSET_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

export function validateName(v: string): string | null {
  const s = v.trim();
  if (s.length < 2) return MSG.nameRequired;
  if (s.length > 100) return MSG.nameMax;
  if (!NAME_RE.test(s)) return MSG.namePattern;
  return null;
}

export function validateEmail(v: string): string | null {
  const s = v.trim();
  if (!s || s.length > 255 || !EMAIL_RE.test(s)) return MSG.email;
  return null;
}

export function validatePhone(v: string): string | null {
  const s = v.trim();
  if (!s) return MSG.phoneRequired;
  if (s.length < 7 || s.length > 30 || !PHONE_RE.test(s)) return MSG.phonePattern;
  const digits = s.replace(/\D/g, '').length;
  if (digits < 7 || digits > 15) return MSG.phoneDigits;
  return null;
}

export function validatePreferredAt(v: string, now = Date.now()): string | null {
  if (!ISO_OFFSET_RE.test(v)) return MSG.futureDate;
  const t = Date.parse(v);
  if (Number.isNaN(t) || t <= now) return MSG.futureDate;
  // Reject absurd dates (more than 1 year ahead).
  if (t > now + 366 * 24 * 3600 * 1000) return MSG.futureDate;
  return null;
}

/** Full server-side validation. Returns field errors, or null when valid. */
export function validateBooking(b: Partial<BookingRequest>): BookingResponse['errors'] | null {
  const errors: NonNullable<BookingResponse['errors']> = {};
  const str = (x: unknown) => (typeof x === 'string' ? x : '');

  if (!UUID_RE.test(str(b.id))) errors.id = 'invalid id';
  const n = validateName(str(b.name)); if (n) errors.name = n;
  const e = validateEmail(str(b.email)); if (e) errors.email = e;
  const p = validatePhone(str(b.phone)); if (p) errors.phone = p;
  const d = validatePreferredAt(str(b.preferred_at)); if (d) errors.preferred_at = d;
  if (b.timezone !== TIMEZONE) errors.timezone = 'invalid timezone';
  if (b.price_eur !== PRICE_EUR) errors.price_eur = 'invalid price';
  if (b.price_consent !== true) errors.price_consent = MSG.consent;

  return Object.keys(errors).length ? errors : null;
}

/**
 * Converts a wall-clock date + time in `timeZone` to an ISO string with offset.
 * e.g. ('2026-12-01', '15:00', 'Europe/Chisinau') -> '2026-12-01T15:00:00+02:00'
 */
export function zonedToIso(date: string, time: string, timeZone = TIMEZONE): string {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const wallUtc = Date.UTC(y, m - 1, d, hh, mm);
  // Two passes handle DST boundaries.
  let offset = tzOffsetMinutes(wallUtc, timeZone);
  offset = tzOffsetMinutes(wallUtc - offset * 60_000, timeZone);
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  const pad = (x: number) => String(x).padStart(2, '0');
  return `${date}T${pad(hh)}:${pad(mm)}:00${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

/** Offset of `timeZone` from UTC (minutes) at the given instant. */
export function tzOffsetMinutes(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(instant));
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return Math.round((asUtc - Math.floor(instant / 1000) * 1000) / 60_000);
}

/** Today's date (yyyy-mm-dd) in the given time zone. */
export function todayIn(timeZone = TIMEZONE, now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
