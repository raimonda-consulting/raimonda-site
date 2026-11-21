import {
  ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, computed, input, output, signal, untracked, viewChild,
} from '@angular/core';
import { SITE } from '../content/site.config';
import { DayCell, addDays, bookingRange, dayLabel, firstBookable, mondayOf, weekCells, weekTitle } from './slots';

/**
 * Day + time in one compact control: a week strip (Mon-Sun) with arrows to page through the weeks up to
 * SITE.schedule.daysAhead, and the chosen day's times (24h) under it. Replaces the browser's own date/time
 * fields, whose format (12h/24h, mm/dd) follows the visitor's system settings rather than the page language.
 *
 * Stateless about the form: it shows `date`/`time` and emits `picked` when either changes.
 */
@Component({
  selector: 'app-slot-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="picker" role="group" aria-labelledby="sp-title">
      <div class="head">
        <span id="sp-title" class="title">День и время</span>
        <div class="nav">
          <span class="month" aria-live="polite">{{ title() }}</span>
          <button type="button" class="arrow" aria-label="Предыдущая неделя" [disabled]="!canPrev()" (click)="shift(-7)">‹</button>
          <button type="button" class="arrow" aria-label="Следующая неделя" [disabled]="!canNext()" (click)="shift(7)">›</button>
        </div>
      </div>

      <div class="week" role="group" aria-label="День">
        @for (d of cells(); track d.date) {
          <button type="button" class="day" [class.on]="d.date === activeDate()" [class.today]="d.date === today"
                  [disabled]="!d.times.length" [attr.aria-pressed]="d.date === activeDate()" [attr.aria-label]="d.label"
                  (click)="pickDay(d)">
            <span class="wd">{{ d.weekday }}</span>
            <span class="num">{{ d.day }}</span>
          </button>
        }
      </div>

      @if (activeDay(); as d) {
        <div class="row">
          <span class="row-label" id="sp-hour">Час</span>
          <div class="strip">
            <button type="button" class="arrow small" aria-label="Раньше" tabindex="-1" (click)="scrollHours(-1)">‹</button>
            <div #hourStrip class="hours" role="group" aria-labelledby="sp-hour">
              @for (h of hours(); track h.hh) {
                <button type="button" class="hour" [class.on]="h.hh === selectedHour()" [class.off-hours]="!h.main"
                        [disabled]="!h.available" [attr.data-hour]="h.hh" [attr.aria-pressed]="h.hh === selectedHour()"
                        [attr.aria-label]="h.hh + ':00, ' + d.label" (click)="pickHour(h.hh)">{{ h.hh }}</button>
              }
            </div>
            <button type="button" class="arrow small" aria-label="Позже" tabindex="-1" (click)="scrollHours(1)">›</button>
          </div>
        </div>
        @if (selectedHour(); as h) {
          <div class="row">
            <span class="row-label" id="sp-min">Минуты</span>
            <div class="minutes" role="group" aria-labelledby="sp-min">
              @for (m of minuteOptions(); track m.mm) {
                <button type="button" class="minute" [class.on]="m.time === time()" [disabled]="!m.available"
                        [attr.aria-pressed]="m.time === time()" [attr.aria-label]="m.time" (click)="pickTime(m.time)">:{{ m.mm }}</button>
              }
            </div>
          </div>
        }
      } @else {
        <p class="empty">На этой неделе нет свободного времени — посмотрите следующую.</p>
      }

      @if (date() && time()) {
        <p class="summary">Выбрано: <strong>{{ selectedLabel() }}, {{ time() }}</strong></p>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .picker { border: 0; padding: 0; margin: 0 0 .6rem; min-width: 0; }
    .head { display: flex; align-items: center; justify-content: space-between; gap: .5rem; margin-bottom: .5rem; }
    .title { font-weight: 500; font-size: .95rem; }
    .nav { display: flex; align-items: center; gap: .15rem; }
    .month { font-size: .85rem; color: var(--muted-foreground); margin-right: .35rem; white-space: nowrap; }
    .arrow {
      width: 2.75rem; height: 2.75rem; border: 1px solid var(--border); border-radius: 50%; background: #fff;
      font-size: 1.3rem; line-height: 1; color: var(--foreground); cursor: pointer; display: grid; place-items: center;
    }
    .arrow:disabled { opacity: .35; cursor: default; }
    .arrow:not(:disabled):hover { border-color: var(--primary); color: var(--primary); }
    .week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: .3rem; }
    .day {
      display: grid; justify-items: center; padding: .35rem 0; min-height: 2.9rem; border: 1px solid var(--border);
      border-radius: .7rem; background: #fff; color: var(--foreground); cursor: pointer; font: inherit;
    }
    .day:not(:disabled):hover { border-color: var(--primary); }
    .day:disabled { background: transparent; border-color: transparent; color: var(--muted-foreground); opacity: .45; cursor: default; }
    .wd { font-size: .7rem; color: var(--muted-foreground); line-height: 1.2; }
    .num { font-size: 1rem; font-weight: 600; line-height: 1.3; }
    .day.today .num { text-decoration: underline; text-underline-offset: 3px; }
    .day.on { background: var(--primary); border-color: var(--primary); color: var(--primary-foreground); }
    .day.on .wd { color: var(--primary-foreground); opacity: .85; }
    .row { display: grid; grid-template-columns: 4.25rem 1fr; align-items: center; gap: .5rem; margin-top: .6rem; }
    .row-label { font-size: .85rem; color: var(--muted-foreground); }
    /* All hours in one row that scrolls sideways (swipe, wheel or the small arrows); opens at the main hours. */
    .strip { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 0; min-width: 0; }
    .arrow.small { width: 1.6rem; height: 2.75rem; border: 0; background: none; font-size: 1.3rem; }
    .hours {
      display: grid; grid-auto-flow: column; grid-auto-columns: 2.75rem; gap: .2rem; overflow-x: auto;
      scroll-snap-type: x mandatory; scroll-behavior: smooth; scrollbar-width: none; padding-block: .1rem;
      mask-image: linear-gradient(90deg, transparent, #000 .75rem, #000 calc(100% - .75rem), transparent);
    }
    .hours::-webkit-scrollbar { display: none; }
    .hour { scroll-snap-align: start; }
    .hour.off-hours:not(.on) { color: var(--muted-foreground); border-style: dashed; }
    .hour:disabled { opacity: .35; cursor: default; }
    .hour {
      min-height: 2.75rem; border: 1px solid var(--border); border-radius: 999px; background: #fff; font: inherit;
      font-weight: 600; font-variant-numeric: tabular-nums; cursor: pointer; color: var(--foreground);
    }
    .hour:not(:disabled):hover { border-color: var(--primary); color: var(--primary); }
    .hour.on { background: var(--primary); border-color: var(--primary); color: var(--primary-foreground); }
    /* One segmented switch: :00 | :15 | :30 | :45 */
    /* Compact switch: only as wide as its options, lighter than the hour buttons. */
    .minutes {
      display: inline-grid; grid-auto-flow: column; grid-auto-columns: 3.1rem; justify-self: start;
      border: 1px solid var(--border); border-radius: 999px; overflow: hidden;
    }
    .minute {
      min-height: 2.1rem; padding: 0; border: 0; border-left: 1px solid var(--border); background: #fff; font: inherit;
      font-size: .85rem; font-variant-numeric: tabular-nums; cursor: pointer; color: var(--foreground);
    }
    /* Touch screens: a bit taller so it stays easy to hit. */
    @media (pointer: coarse) { .minute { min-height: 2.5rem; } .minutes { grid-auto-columns: 3.4rem; } }
    .minute:first-child { border-left: 0; }
    .minute:not(:disabled):hover { color: var(--primary); }
    .minute:disabled { color: var(--muted-foreground); opacity: .4; cursor: default; }
    .minute.on { background: var(--primary); color: var(--primary-foreground); }
    @media (max-width: 380px) { .row { grid-template-columns: 1fr; gap: .3rem; } }
    .day:focus-visible, .hour:focus-visible, .minute:focus-visible, .arrow:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
    .empty { margin: .6rem 0 0; font-size: .88rem; color: var(--muted-foreground); }
    .summary { margin: .6rem 0 0; font-size: .88rem; color: var(--muted-foreground); }
    .summary strong { color: var(--foreground); }
  `,
})
export class SlotPicker {
  /** Selected date (yyyy-mm-dd) and time ("HH:mm"), from the form. */
  readonly date = input('');
  readonly time = input('');
  readonly picked = output<{ date: string; time: string }>();

  private readonly range = bookingRange();
  protected readonly today = this.range.today;
  private readonly first = firstBookable() || this.range.today;

  /** Monday of the week on screen. */
  private readonly monday = signal(mondayOf(this.first));
  /** Day whose times are showing (tapped); otherwise the selected day or the week's first bookable day. */
  private readonly viewed = signal<string | null>(null);

  protected readonly cells = computed(() => weekCells(this.monday()));
  protected readonly title = computed(() => weekTitle(this.monday()));
  /** No paging back past the first week that has free times (earlier weeks are all past or days off). */
  protected readonly canPrev = computed(() => this.monday() > mondayOf(this.first));
  protected readonly canNext = computed(() => addDays(this.monday(), 7) <= this.range.last);

  protected readonly activeDate = computed(() => {
    const inWeek = (d: string | null) => !!d && this.cells().some((c) => c.date === d && c.times.length);
    const v = this.viewed(), sel = this.date();
    if (inWeek(v)) return v!;
    if (inWeek(sel)) return sel;
    return this.cells().find((c) => c.times.length)?.date ?? '';
  });
  protected readonly activeDay = computed(() => this.cells().find((c) => c.date === this.activeDate()));
  protected readonly selectedLabel = computed(() => (this.date() ? dayLabel(this.date()) : ''));

  /** Hours ("10", "11", ...) with at least one free time on the day on screen. */
  /** Every schedulable hour (00-23 by default) for the day on screen; main hours vs. off-hours, free or not. */
  protected readonly hours = computed(() => {
    const times = this.activeDay()?.times ?? [], { hours, mainHours } = SITE.schedule;
    return Array.from({ length: hours.to - hours.from + 1 }, (_, i) => {
      const n = hours.from + i, hh = String(n).padStart(2, '0');
      return { hh, main: n >= mainHours.from && n <= mainHours.to, available: times.some((t) => t.startsWith(hh + ':')) };
    });
  });

  private readonly hourStrip = viewChild<ElementRef<HTMLElement>>('hourStrip');

  constructor() {
    // When a day comes on screen, scroll the hour strip to the chosen hour, else to the start of the main hours.
    afterRenderEffect(() => {
      const strip = this.hourStrip()?.nativeElement;
      this.activeDate();
      if (!strip) return;
      const target = untracked(() => this.selectedHour()) ?? String(SITE.schedule.mainHours.from).padStart(2, '0');
      const el = strip.querySelector<HTMLElement>(`[data-hour="${target}"]`);
      if (el) strip.scrollTo({ left: el.offsetLeft - strip.offsetLeft - 8, behavior: 'instant' });
    });
  }

  /** Arrows next to the strip: scroll by about four hours. */
  protected scrollHours(dir: 1 | -1): void {
    const strip = this.hourStrip()?.nativeElement;
    strip?.scrollBy({ left: dir * strip.clientWidth * 0.6, behavior: 'smooth' });
  }
  /** The chosen hour, if the chosen time is on the day on screen. */
  protected readonly selectedHour = computed(() =>
    this.date() === this.activeDate() && this.time() ? this.time().slice(0, 2) : null);
  /** :00 / :15 / :30 / :45 for the chosen hour; too-soon (today) or unscheduled ones are disabled. */
  protected readonly minuteOptions = computed(() => {
    const h = this.selectedHour(), times = this.activeDay()?.times ?? [];
    return SITE.schedule.minutes.map((m) => {
      const mm = String(m).padStart(2, '0'), time = `${h}:${mm}`;
      return { mm, time, available: times.includes(time) };
    });
  });

  /** An hour tap picks HH:00 (or the same minutes as before, else the first free quarter of that hour). */
  protected pickHour(h: string): void {
    const times = this.activeDay()?.times ?? [];
    const sameMinutes = this.time() ? `${h}:${this.time().slice(3, 5)}` : '';
    const time = times.includes(`${h}:00`) ? `${h}:00` : times.includes(sameMinutes) ? sameMinutes : times.find((t) => t.startsWith(h + ':'));
    if (time) this.pickTime(time);
  }

  protected pickTime(time: string): void {
    this.picked.emit({ date: this.activeDate(), time });
  }

  protected shift(days: number): void {
    this.monday.update((m) => addDays(m, days));
    this.viewed.set(null);
  }

  protected pickDay(d: DayCell): void {
    this.viewed.set(d.date);
    // Keep the chosen time if the new day offers it, so switching days doesn't lose the hour.
    if (this.time() && d.times.includes(this.time())) this.picked.emit({ date: d.date, time: this.time() });
  }
}
