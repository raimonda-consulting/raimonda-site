import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { Icon } from '../shared/icon';

/**
 * Floating "Записаться" button for phones and tablets (<= 1024px), where the header's booking button is
 * folded into the burger menu. Desktop already has it in the sticky header, so this is hidden there.
 *
 * - Pages with the booking section (#booking) scroll to it in place; other pages open /contact#booking.
 * - Hidden while the booking section is on screen, so it never covers the form it points to.
 */
@Component({
  selector: 'app-sticky-cta',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="btn btn-primary sticky-cta" [class.hidden]="hidden()"
       [routerLink]="hasForm() ? [] : '/contact'" fragment="booking"
       [attr.aria-hidden]="hidden()" [attr.tabindex]="hidden() ? -1 : null">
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
  protected readonly hasForm = signal(false);
  protected readonly hidden = signal(false);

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
    this.hasForm.set(!!section);
    this.hidden.set(false);
    if (!section || typeof IntersectionObserver === 'undefined') return;
    // Hidden as soon as any part of the booking section is visible.
    this.observer = new IntersectionObserver(([entry]) => this.hidden.set(entry.isIntersecting));
    this.observer.observe(section);
  }
}
