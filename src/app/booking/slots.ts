import { TIMEZONE, todayIn, tzOffsetMinutes } from '../../../shared/booking';
import { SITE } from '../content/site.config';

type Schedule = typeof SITE.schedule;

/** One day cell in the week strip. Dates are Chișinău calendar days (yyyy-mm-dd). */
export interface DayCell {
  date: string;
  /** "Пн" ... "Вс" */
  weekday: string;
  /** "24" */
  day: string;
  /** "понедельник, 24 ноября" (screen readers, summary line). */
  label: string;
  /** Bookable times ("HH:mm", 24h); empty = not bookable (day off, past, too soon, beyond the range). */
  times: string[];
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('ru-RU', { ...o, timeZone: 'UTC' });
const WEEKDAY = fmt({ weekday: 'short' });
const LABEL = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const MONTH_YEAR = fmt({ month: 'long', year: 'numeric' });
const MONTH = fmt({ month: 'long' });

const toUtc = (date: string) => { const [y, m, d] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const toIso = (d: Date) => d.toISOString().slice(0, 10);
const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const addDays = (date: string, n: number) => { const d = toUtc(date); d.setUTCDate(d.getUTCDate() + n); return toIso(d); };
/** Monday of the week containing `date`. */
export const mondayOf = (date: string) => addDays(date, -((toUtc(date).getUTCDay() + 6) % 7));

/** Today and the last bookable date (Chișinău), per SITE.schedule.daysAhead. */
export function bookingRange(now = new Date(), schedule: Schedule = SITE.schedule): { today: string; last: string } {
  const today = todayIn(TIMEZONE, now);
  return { today, last: addDays(today, schedule.daysAhead - 1) };
}

/** Bookable times on `date`: the weekday's hours, minus today's times that are too soon. */
export function timesOn(date: string, now = new Date(), schedule: Schedule = SITE.schedule): string[] {
  const { today, last } = bookingRange(now, schedule);
  if (date < today || date > last) return [];
  if (!schedule.days.includes(toUtc(date).getUTCDay())) return [];
  const pad = (n: number) => String(n).padStart(2, '0');
  const hours = Array.from({ length: schedule.hours.to - schedule.hours.from + 1 }, (_, i) => schedule.hours.from + i);
  const times = hours.flatMap((h) => schedule.minutes.map((m) => `${pad(h)}:${pad(m)}`));
  if (date !== today) return times;
  const local = new Date(now.getTime() + tzOffsetMinutes(now.getTime(), TIMEZONE) * 60_000);
  const nowMinutes = local.getUTCHours() * 60 + local.getUTCMinutes();
  return times.filter((t) => toMinutes(t) >= nowMinutes + schedule.minLeadMinutes);
}

/** The 7 days (Mon-Sun) of the week starting `monday`. */
export function weekCells(monday: string, now = new Date(), schedule: Schedule = SITE.schedule): DayCell[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    const d = toUtc(date);
    return { date, weekday: cap(WEEKDAY.format(d)), day: String(d.getUTCDate()), label: LABEL.format(d), times: timesOn(date, now, schedule) };
  });
}

/** First date with bookable times, or '' if none within the range. */
export function firstBookable(now = new Date(), schedule: Schedule = SITE.schedule): string {
  const { today } = bookingRange(now, schedule);
  for (let i = 0; i < schedule.daysAhead; i++) {
    const date = addDays(today, i);
    if (timesOn(date, now, schedule).length) return date;
  }
  return '';
}

/** "Ноябрь 2026", or "Ноябрь – декабрь 2026" when the week spans two months. */
export function weekTitle(monday: string): string {
  const a = toUtc(monday), b = toUtc(addDays(monday, 6));
  if (a.getUTCMonth() === b.getUTCMonth()) return cap(MONTH_YEAR.format(a)).replace(/\s?г\.?$/, '');
  return `${cap(MONTH.format(a))} – ${MONTH_YEAR.format(b).replace(/\s?г\.?$/, '')}`;
}

/** "понедельник, 24 ноября" for a yyyy-mm-dd date. */
export const dayLabel = (date: string) => LABEL.format(toUtc(date));
