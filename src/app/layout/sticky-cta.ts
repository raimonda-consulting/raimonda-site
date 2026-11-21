import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { BookingDialogService, BookingLink } from '../booking/booking-dialog';
import { ConsentService } from '../core/consent.service';
import { Icon } from '../shared/icon';

/**
 * Floating "Записаться" button for phones and tablets (<= 1024px), where the header's booking button is
 * folded into the burger menu. Desktop already has it in the sticky header, so this is hidden there.
 *
 * - Opens the booking popup (BookingLink); without JavaScript it links to /consultations#booking.
 * - Hidden while the contact page's own form (#booking) is on screen, while the popup is open, and
 *   while the cookie banner occupies the bottom of the screen.
 */
@Component({
  selector: 'app-sticky-cta',
  imports: [RouterLink, BookingLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="btn btn-primary sticky-cta" [class.hidden]="isHidden()"
       routerLink="/consultations" fragment="booking" appBooking="sticky"
       [attr.aria-hidden]="isHidden()" [attr.tabindex]="isHidden() ? -1 : null">
      Записаться <app-icon name="arrow" />
    </a>
  `,
  styles: `
    .sticky-cta { display: none; }
    @media (max-width: 1024px) {
      .sticky-cta {
        display: inline-flex; position: fixed; z-index: 40; left: 50%; bottom: 1rem;
        transform: translateX(-50%); padding-inline: 1.75rem; min-height: 3rem;
        box-shadow: 0 10px 30px -8px rgb(40 50 20 / .5);
        transition: opacity .25s, transform .25s, visibility .25s;
      }
      .sticky-cta.hidden { opacity: 0; visibility: hidden; transform: translate(-50%, 1rem); pointer-events: none; }
    }
    @media (prefers-reduced-motion: reduce) { .sticky-cta { transition: none; } }
  `,
})
export class StickyCta {
  protected readonly hidden = signal(false);
  private readonly consent = inject(ConsentService);
  /** Also out of the way while the cookie banner occupies the bottom of the screen. */
  private readonly booking = inject(BookingDialogService);
  protected readonly isHidden = computed(() => this.hidden() || this.consent.bannerOpen() || this.booking.isOpen());

  private readonly doc = inject(DOCUMENT);
  private observer?: IntersectionObserver;

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.observer?.disconnect());

    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed(destroyRef))
      // The new page renders after NavigationEnd; look for the form on the next tick.
      .subscribe(() => setTimeout(() => this.watchBookingSection()));
    setTimeout(() => this.watchBookingSection());
  }

  private watchBookingSection(): void {
    this.observer?.disconnect();
    const section = this.doc.getElementById('booking');
    this.hidden.set(false);
    if (!section || typeof IntersectionObserver === 'undefined') return;
    // Hidden as soon as any part of the booking section is visible.
    this.observer = new IntersectionObserver(([entry]) => this.hidden.set(entry.isIntersecting));
    this.observer.observe(section);
  }
}
