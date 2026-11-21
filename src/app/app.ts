import { ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Header } from './layout/header';
import { Footer } from './layout/footer';
import { StickyCta } from './layout/sticky-cta';
import { AnalyticsService } from './core/analytics.service';
import { ConsentService } from './core/consent.service';
import { CookieBanner } from './layout/cookie-banner';
import { BookingDialog } from './booking/booking-dialog';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, StickyCta, BookingDialog, CookieBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-header />
    <main id="main"><router-outlet /></main>
    <app-footer />
    <app-sticky-cta />
    <app-booking-dialog />
    <app-cookie-banner />
  `,
})
export class App {
  constructor() {
    const analytics = inject(AnalyticsService);
    // Consent Mode defaults first; GTM loads only once the visitor allows analytics and/or ads.
    inject(ConsentService).init();

    // Anchor links (#booking, /services#emigraciya, ...) are scrolled by Angular, which ignores CSS
    // scroll-margin-top. Offset them by the sticky header's height so the target isn't hidden under it.
    const doc = inject(DOCUMENT);
    inject(ViewportScroller).setOffset(() => [0, (doc.querySelector('app-header')?.getBoundingClientRect().height ?? 72) + 16]);

    let first = true;
    inject(Router)
      .events.pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((e) => {
        // The initial page view is sent by GTM itself; only report SPA navigations.
        if (first) { first = false; return; }
        analytics.pageView(e.urlAfterRedirects);
      });
  }
}
