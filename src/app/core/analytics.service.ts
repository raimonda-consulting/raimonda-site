import { DOCUMENT, Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SITE } from '../content/site.config';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/**
 * Loads Google Tag Manager in the browser, only on production hostnames.
 * GA4 and Google Ads tags are managed inside the GTM container.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly doc = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private enabled = false;

  init(): void {
    if (!this.isBrowser || this.enabled || !SITE.gtmId) return;
    const host = this.doc.location.hostname;
    if (!(SITE.productionHosts as readonly string[]).includes(host)) return;

    this.enabled = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const s = this.doc.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${SITE.gtmId}`;
    this.doc.head.appendChild(s);
  }

  /** Virtual page view for SPA navigations (use a "History Change" or custom-event trigger in GTM). */
  pageView(path: string): void {
    this.push({ event: 'page_view_spa', page_path: path });
  }

  /** Fired after a booking is accepted by the server. Hook the Ads conversion to this event in GTM. */
  bookingSubmitted(): void {
    this.push({ event: 'booking_submitted', value: SITE.priceEur, currency: 'EUR' });
  }

  private push(data: Record<string, unknown>): void {
    if (!this.enabled) return;
    window.dataLayer!.push(data);
  }
}
