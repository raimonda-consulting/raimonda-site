import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIMITS, checkWindow, clientIp, expiryFor } from './rate-limit';

test('clientIp takes the last X-Forwarded-For entry (the one Google appends)', () => {
  assert.equal(clientIp('95.65.111.129'), '95.65.111.129');
  assert.equal(clientIp('1.2.3.4,95.65.111.129'), '95.65.111.129'); // spoofed first entry ignored
  assert.equal(clientIp('1.2.3.4, 5.6.7.8 , 95.65.111.129 '), '95.65.111.129');
  assert.equal(clientIp('2a02:2f0e::1'), '2a02:2f0e::1');
  assert.equal(clientIp(''), '');
  assert.equal(clientIp(undefined), '');
  assert.equal(clientIp(' , '), '');
});

test('checkWindow allows up to max events per window, then blocks', () => {
  const { max, windowMs } = LIMITS.attempts;
  const t0 = 1_000_000;
  let w = undefined as ReturnType<typeof checkWindow>['next'] | undefined;
  for (let i = 1; i <= max; i++) {
    const c = checkWindow(w, 'attempts', t0 + i);
    assert.equal(c.allowed, true, `event ${i}`);
    assert.deepEqual(c.next, { start: t0 + 1, count: i });
    w = c.next;
  }
  const blocked = checkWindow(w, 'attempts', t0 + max + 1);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSec, Math.ceil((t0 + 1 + windowMs - (t0 + max + 1)) / 1000));
});

test('checkWindow starts a fresh window once the old one has ended', () => {
  const { max, windowMs } = LIMITS.bookings;
  const full = { start: 0, count: max };
  assert.equal(checkWindow(full, 'bookings', windowMs - 1).allowed, false);
  const c = checkWindow(full, 'bookings', windowMs);
  assert.equal(c.allowed, true);
  assert.deepEqual(c.next, { start: windowMs, count: 1 });
});

test('checkWindow treats a window starting in the future (clock skew) as fresh', () => {
  const c = checkWindow({ start: 10_000, count: 999 }, 'attempts', 5_000);
  assert.equal(c.allowed, true);
  assert.deepEqual(c.next, { start: 5_000, count: 1 });
});

test('retryAfterSec is at least 1', () => {
  const { max, windowMs } = LIMITS.attempts;
  assert.equal(checkWindow({ start: 0, count: max }, 'attempts', windowMs - 1).retryAfterSec, 1);
});

test('expiryFor is the end of the latest window', () => {
  assert.equal(expiryFor({}), 0);
  assert.equal(expiryFor({ attempts: { start: 100, count: 1 } }), 100 + LIMITS.attempts.windowMs);
  assert.equal(
    expiryFor({ attempts: { start: 100, count: 1 }, bookings: { start: 50, count: 1 } }),
    Math.max(100 + LIMITS.attempts.windowMs, 50 + LIMITS.bookings.windowMs),
  );
});
