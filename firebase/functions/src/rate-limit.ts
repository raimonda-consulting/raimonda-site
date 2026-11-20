/**
 * Per-IP rate limiting for the booking API.
 *
 * One Firestore document per client (rateLimits/{ipHash}) holds fixed-window counters, updated inside
 * transactions, so parallel requests can't slip past the limit. A TTL policy on `expireAt` deletes
 * stale documents (see README "Rate limiting").
 *
 * The pure functions here (clientIp, checkWindow) are unit-tested in rate-limit.test.ts.
 */

/** Limits. `attempts` counts every POST (valid or not); `bookings` counts saved bookings. */
export const LIMITS = {
  attempts: { max: 5, windowMs: 10 * 60_000 },
  bookings: { max: 5, windowMs: 60 * 60_000 },
} as const;
export type LimitName = keyof typeof LIMITS;

/** Counter for one fixed window. */
export interface Window {
  /** Window start, ms since epoch. */
  start: number;
  count: number;
}

/** Shape of a rateLimits/{ipHash} document. */
export type RateDoc = Partial<Record<LimitName, Window>> & { expireAt?: unknown };

/**
 * The real client IP on Cloud Functions (2nd gen) / Cloud Run.
 *
 * Google's front end APPENDS the address it saw to whatever X-Forwarded-For the client sent, so only the
 * LAST entry is trustworthy; everything before it is client-controlled. (Verified on this project:
 * sending "X-Forwarded-For: 1.2.3.4" arrives as "1.2.3.4,<real ip>". Express's req.ip returns the
 * first entry, so it is spoofable too.)
 */
export function clientIp(xForwardedFor: string | undefined): string {
  const parts = (xForwardedFor ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return parts.at(-1) ?? '';
}

export interface WindowCheck {
  allowed: boolean;
  /** The counter to store if the request goes ahead (count already incremented). */
  next: Window;
  /** Seconds until the current window ends (for Retry-After). */
  retryAfterSec: number;
}

/** Fixed-window check: is one more event allowed, and what does the counter become? */
export function checkWindow(current: Window | undefined, name: LimitName, now: number): WindowCheck {
  const { max, windowMs } = LIMITS[name];
  const fresh = !current || !(current.start <= now && now < current.start + windowMs);
  const start = fresh ? now : current.start;
  const count = fresh ? 0 : current.count;
  return {
    allowed: count < max,
    next: { start, count: count + 1 },
    retryAfterSec: Math.max(1, Math.ceil((start + windowMs - now) / 1000)),
  };
}

/** When a rate document can be deleted: after its longest window has ended. */
export function expiryFor(doc: RateDoc): number {
  let end = 0;
  for (const name of Object.keys(LIMITS) as LimitName[]) {
    const w = doc[name];
    if (w) end = Math.max(end, w.start + LIMITS[name].windowMs);
  }
  return end;
}
