import {
  ChangeDetectionStrategy, Component, DOCUMENT, ElementRef, PLATFORM_ID, inject, output, signal, viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import {
  BookingRequest, BookingResponse, MSG, PRICE_EUR, TIMEZONE,
  validateEmail, validateName, validatePhone, validatePreferredAt, zonedToIso,
} from '../../../shared/booking';
import { RouterLink } from '@angular/router';
import { SITE } from '../content/site.config';
import { AnalyticsService } from '../core/analytics.service';
import { Icon } from '../shared/icon';
import { SlotPicker } from './slot-picker';

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: Record<string, unknown>) => string; reset: (id?: string) => void };
  }
}

const fromFn = (fn: (v: string) => string | null) =>
  (c: AbstractControl): ValidationErrors | null => {
    const msg = fn(String(c.value ?? ''));
    return msg ? { msg } : null;
  };

const uuid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : '00000000-0000-4000-8000-000000000000'.replace(/0/g, () => ((Math.random() * 16) | 0).toString(16));

@Component({
  selector: 'app-booking-form',
  imports: [ReactiveFormsModule, RouterLink, Icon, SlotPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booking-form.html',
  styleUrl: './booking-form.scss',
})
export class BookingForm {
  private readonly fb = inject(FormBuilder);
  private readonly analytics = inject(AnalyticsService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly doc = inject(DOCUMENT);

  /**
   * Bookings are sent only on the production domain (SITE.productionHosts). On localhost, staging and
   * *.pages.dev the form validates as usual but shows a "development version" notice instead of sending,
   * so test visits never reach the consultant. Testing real sending off-domain on purpose:
   * run localStorage.setItem('booking-live', '1') in the browser console (removeItem to undo).
   */
  private readonly live = this.isBrowser && (
    (SITE.productionHosts as readonly string[]).includes(this.doc.location.hostname) || this.forcedLive());
  protected readonly demo = signal(false);
  protected readonly mainSiteUrl = SITE.siteUrl;

  protected readonly price = PRICE_EUR;
  protected readonly msg = MSG;
  protected readonly step = signal<1 | 2>(1);
  protected readonly submitting = signal(false);
  protected readonly done = signal<{ date: string; time: string } | null>(null);
  protected readonly submitError = signal('');
  protected readonly turnstileEnabled = !!SITE.turnstileSiteKey;

  /** Emitted once the server accepted the booking (the popup uses it to start fresh next time). */
  readonly completed = output<void>();

  private readonly requestId = uuid();
  private turnstileToken = '';
  private readonly turnstileEl = viewChild<ElementRef<HTMLElement>>('turnstile');

  protected readonly contacts = this.fb.nonNullable.group({
    name: ['', fromFn(validateName)],
    email: ['', fromFn(validateEmail)],
    phone: ['', fromFn(validatePhone)],
  });

  protected readonly schedule = this.fb.nonNullable.group(
    {
      date: ['', Validators.required],
      time: ['', Validators.required],
      consent: [false, Validators.requiredTrue],
    },
    {
      validators: (g: AbstractControl) => {
        const { date, time } = g.value as { date: string; time: string };
        if (!date || !time) return { when: MSG.futureDate };
        return validatePreferredAt(zonedToIso(date, time)) ? { when: MSG.futureDate } : null;
      },
    },
  );

  /** Honeypot: humans never see or fill it. */
  protected readonly website = this.fb.nonNullable.control('');

  protected err(ctrl: AbstractControl): string | null {
    return ctrl.touched && ctrl.errors ? (ctrl.errors['msg'] ?? null) : null;
  }

  protected next(): void {
    this.contacts.markAllAsTouched();
    if (this.contacts.invalid) return;
    this.step.set(2);
    this.mountTurnstile();
  }

  protected back(): void {
    this.step.set(1);
  }

  /** From the day/time picker. Marked touched so a stale "choose a future time" error updates at once. */
  protected pickSlot(s: { date: string; time: string }): void {
    this.schedule.patchValue(s);
    this.schedule.controls.date.markAsTouched();
    this.schedule.controls.time.markAsTouched();
  }

  protected async submit(): Promise<void> {
    this.schedule.markAllAsTouched();
    if (this.schedule.invalid || this.submitting()) return;
    if (this.turnstileEnabled && !this.turnstileToken) {
      this.submitError.set('Подтвердите, что вы не робот.');
      return;
    }
    if (!this.live) {
      this.demo.set(true); // development copy of the site: nothing is sent
      return;
    }

    const c = this.contacts.getRawValue();
    const s = this.schedule.getRawValue();
    const body: BookingRequest = {
      id: this.requestId,
      name: c.name.trim(),
      email: c.email.trim(),
      phone: c.phone.trim(),
      preferred_at: zonedToIso(s.date, s.time),
      timezone: TIMEZONE,
      price_eur: PRICE_EUR,
      price_consent: true,
      website: this.website.value,
      turnstile_token: this.turnstileToken || undefined,
    };

    this.submitting.set(true);
    this.submitError.set('');
    try {
      const res = await fetch(SITE.bookingApiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as BookingResponse;
      if (!res.ok || !data.success) {
        this.submitError.set(
          data.error ?? 'Не удалось отправить заявку. Попробуйте ещё раз.',
        );
        if (this.turnstileEnabled) window.turnstile?.reset();
        return;
      }
      this.done.set({ date: this.formatDate(s.date), time: s.time });
      this.analytics.bookingSubmitted();
      this.completed.emit();
    } catch {
      this.submitError.set('Не удалось отправить заявку. Проверьте подключение и попробуйте ещё раз.');
    } finally {
      this.submitting.set(false);
    }
  }

  private forcedLive(): boolean {
    try { return this.doc.defaultView?.localStorage.getItem('booking-live') === '1'; } catch { return false; }
  }

  private formatDate(iso: string): string {
    const [y, m, d] = iso.split('-').map(Number);
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(Date.UTC(y, m - 1, d)));
  }

  private mountTurnstile(): void {
    if (!this.turnstileEnabled || !this.isBrowser) return;
    const render = () => {
      const el = this.turnstileEl()?.nativeElement;
      if (!el || !window.turnstile || el.childElementCount) return;
      window.turnstile.render(el, {
        sitekey: SITE.turnstileSiteKey,
        language: 'ru',
        callback: (t: string) => (this.turnstileToken = t),
        'expired-callback': () => (this.turnstileToken = ''),
      });
    };
    if (window.turnstile) {
      setTimeout(render);
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = render;
    document.head.appendChild(s);
  }
}
