import { DOCUMENT, Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SITE } from '../content/site.config';

declare global {
  interface Window {
    /** GTM's queue. Consent Mode commands are pushed as `arguments` objects (see ConsentService). */
    dataLayer?: unknown[];
  }
}

/**
 * Google Tag Manager (GA4 and Google Ads tags live inside the container).
 *
 * Not started on its own: ConsentService calls load() once the visitor allows analytics and/or ads,
 * after pushing the Consent Mode defaults. GTM only ever loads on production hostnames.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly doc = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private enabled = false;

  load(): void {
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

  /** The booking popup was opened (funnel step before booking_submitted). */
  bookingOpened(source: string): void {
    this.push({ event: 'booking_open', booking_source: source });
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
