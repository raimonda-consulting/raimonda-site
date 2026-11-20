import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Header } from './layout/header';
import { Footer } from './layout/footer';
import { AnalyticsService } from './core/analytics.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-header />
    <main id="main"><router-outlet /></main>
    <app-footer />
  `,
})
export class App {
  constructor() {
    const analytics = inject(AnalyticsService);
    analytics.init();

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
