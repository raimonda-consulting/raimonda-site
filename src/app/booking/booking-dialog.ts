import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, Directive, ElementRef, Injectable, PLATFORM_ID, effect, inject, input, signal,
  viewChild,
} from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs';
import { SITE } from '../content/site.config';
import { AnalyticsService } from '../core/analytics.service';
import { Icon } from '../shared/icon';
import { BookingForm } from './booking-form';

/** Opens / closes the booking popup from anywhere (links, sticky button). */
@Injectable({ providedIn: 'root' })
export class BookingDialogService {
  private readonly analytics = inject(AnalyticsService);
  readonly isOpen = signal(false);

  open(source = 'link'): void {
    if (this.isOpen()) return;
    this.isOpen.set(true);
    this.analytics.bookingOpened(source);
  }

  close(): void { this.isOpen.set(false); }
}

/**
 * Makes a "Записаться" link open the booking popup instead of navigating.
 * The link keeps its href (/consultations#booking), so ctrl/cmd/middle-click, "open in new tab" and browsers
 * without JavaScript still reach the booking form on the contact page.
 *
 *   <a routerLink="/consultations" fragment="booking" appBooking="hero">Записаться</a>
 */
@Directive({
  selector: 'a[appBooking]',
  host: { 'aria-haspopup': 'dialog' },
})
export class BookingLink {
  /** Where the click came from, for analytics (e.g. "header", "hero"). */
  readonly appBooking = input('');
  private readonly dialog = inject(BookingDialogService);

  constructor() {
    // Capture phase: runs before RouterLink's own click handler on the same element, so it can stop it.
    inject(ElementRef<HTMLAnchorElement>).nativeElement.addEventListener('click', (e: MouseEvent) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // new tab/window: navigate
      e.preventDefault();
      e.stopImmediatePropagation();
      this.dialog.open(this.appBooking() || 'link');
    }, { capture: true });
  }
}

/**
 * The booking popup. One instance in the app shell; native <dialog> gives focus handling, Esc to close
 * and a backdrop. Full-screen on phones, a centred card on larger screens.
 *
 * Closing keeps whatever was typed; after a successful booking the next opening starts a fresh form.
 */
@Component({
  selector: 'app-booking-dialog',
  imports: [BookingForm, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg class="dlg" aria-labelledby="bd-title" (close)="onNativeClose()" (click)="onBackdropClick($event)">
      <div class="inner">
        <button type="button" class="close" aria-label="Закрыть" (click)="dialog.close()"><app-icon name="close" /></button>
        <h2 id="bd-title">Записаться на консультацию</h2>
        <p class="muted">Оставьте заявку — я свяжусь с вами лично для подтверждения встречи</p>
        <p class="pill"><app-icon name="wallet" /> Стоимость первой встречи — {{ price }} евро</p>
        @if (rendered()) {
          @for (k of [generation()]; track k) {
            <app-booking-form (completed)="completed = true" />
          }
        }
      </div>
    </dialog>
  `,
  styles: `
    .dlg {
      width: min(36rem, calc(100vw - 2rem)); max-height: calc(100dvh - 2rem); padding: 0; border: 0;
      border-radius: 1.5rem; background: #fff; color: inherit; box-shadow: 0 30px 80px -20px rgb(30 35 20 / .45);
      overflow: auto; overscroll-behavior: contain;
    }
    .dlg::backdrop { background: rgb(40 35 25 / .45); backdrop-filter: blur(3px); }
    .dlg[open] { animation: pop .2s ease-out; }
    @keyframes pop { from { opacity: 0; transform: translateY(12px) scale(.98); } }
    .inner { position: relative; padding: 2rem 1.75rem 1.75rem; text-align: center; }
    h2 { font-size: clamp(1.6rem, 5vw, 2rem); margin: 0 2rem .5rem; }
    .muted { margin: 0; }
    .pill { margin: 1rem 0 1.5rem; }
    .close {
      position: absolute; top: .75rem; right: .75rem; width: 2.75rem; height: 2.75rem; display: grid; place-items: center;
      background: none; border: 0; border-radius: 50%; cursor: pointer; color: var(--foreground); --icon-size: 1.4rem;
    }
    .close:hover { background: var(--cream); }
    /* The form component has its own card; inside the popup it doesn't need a second frame. */
    .inner ::ng-deep app-booking-form { max-width: none; }
    .inner ::ng-deep .form-card { border: 0; box-shadow: none; padding: 0; border-radius: 0; }
    @media (max-width: 600px) {
      .dlg { width: 100vw; max-width: 100vw; height: 100dvh; max-height: 100dvh; border-radius: 0; margin: 0; }
      .inner { padding: 1.25rem 1.1rem 2rem; }
    }
    @media (prefers-reduced-motion: reduce) { .dlg[open] { animation: none; } }
  `,
})
export class BookingDialog {
  protected readonly dialog = inject(BookingDialogService);
  protected readonly price = SITE.priceEur;
  /** The form is created on first opening (not during prerender) and kept while the popup is closed. */
  protected readonly rendered = signal(false);
  /** Bumped after a successful booking, so the next opening shows a fresh form. */
  protected readonly generation = signal(0);
  protected completed = false;

  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
    effect(() => {
      if (!isBrowser) return;
      const el = this.dlg().nativeElement;
      if (this.dialog.isOpen()) {
        this.rendered.set(true);
        if (!el.open) el.showModal();
      } else if (el.open) {
        el.close();
      }
    });
    const router = inject(Router);
    // A link inside the popup (e.g. the privacy policy) navigates away: close it.
    router.events.pipe(filter((e) => e instanceof NavigationStart)).subscribe(() => this.dialog.close());
    // Arriving at any page with #booking (old /contact#booking links, "open in new tab", shared links) opens
    // the popup: the form lives only here. In-page "Записаться" clicks don't navigate (BookingLink), so no double.
    if (isBrowser) {
      router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
        if (router.parseUrl(e.urlAfterRedirects).fragment === 'booking') this.dialog.open('url');
      });
    }
  }

  /** Esc key or dialog.close(): keep the service in sync, and reset after a finished booking. */
  protected onNativeClose(): void {
    this.dialog.close();
    if (this.completed) {
      this.completed = false;
      this.generation.update((g) => g + 1);
    }
  }

  /** A click on the dimmed area outside the card (the event target is the <dialog> itself). */
  protected onBackdropClick(e: MouseEvent): void {
    if (e.target === this.dlg().nativeElement) this.dialog.close();
  }
}
