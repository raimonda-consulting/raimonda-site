import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { AnalyticsService } from './analytics.service';

/** What the visitor allowed. Strictly necessary storage (this choice itself) needs no consent. */
export interface ConsentChoice {
  /** Google Analytics 4: analytics_storage. */
  analytics: boolean;
  /** Google Ads: ad_storage, ad_user_data, ad_personalization. */
  ads: boolean;
}

interface StoredConsent extends ConsentChoice {
  /** When the choice was made (ms). Asked again after CONSENT_MAX_AGE_MS. */
  at: number;
}

const STORAGE_KEY = 'cookie-consent-v1';
const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * Cookie consent + Google Consent Mode v2 ("basic" mode).
 *
 * - Consent defaults are pushed to the dataLayer first, all denied.
 * - Google Tag Manager is loaded ONLY after the visitor allows analytics and/or ads, so a visitor who
 *   rejects (or hasn't chosen yet) sends nothing to Google at all.
 * - The GA4 / Google Ads tags inside GTM read the consent state, so "analytics only" keeps Ads off.
 * - Withdrawing consent sends a consent update and deletes the Google cookies already set.
 */
@Injectable({ providedIn: 'root' })
export class ConsentService {
  private readonly doc = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly analytics = inject(AnalyticsService);

  /** The saved choice, or null while the visitor hasn't decided. */
  readonly choice = signal<ConsentChoice | null>(null);
  /** Whether the banner is showing. Never shown during prerendering. */
  readonly bannerOpen = signal(false);

  init(): void {
    if (!this.isBrowser) return;
    this.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      functionality_storage: 'denied',
      personalization_storage: 'denied',
      security_storage: 'granted',
    });
    this.gtag('set', 'ads_data_redaction', true);

    const stored = this.read();
    if (stored) this.apply(stored, false);
    else this.bannerOpen.set(true);
  }

  acceptAll(): void { this.save({ analytics: true, ads: true }); }
  rejectAll(): void { this.save({ analytics: false, ads: false }); }

  save(choice: ConsentChoice): void {
    const previous = this.choice();
    this.write({ ...choice, at: Date.now() });
    this.apply(choice, true);
    if (previous && ((previous.analytics && !choice.analytics) || (previous.ads && !choice.ads))) {
      this.deleteGoogleCookies(choice);
    }
    this.bannerOpen.set(false);
  }

  /** Re-open the banner so the visitor can change their choice (footer link). */
  open(): void { this.bannerOpen.set(true); }

  private apply(choice: ConsentChoice, isUpdate: boolean): void {
    this.choice.set(choice);
    if (isUpdate || choice.analytics || choice.ads) {
      const ads = choice.ads ? 'granted' : 'denied';
      this.gtag('consent', 'update', {
        analytics_storage: choice.analytics ? 'granted' : 'denied',
        ad_storage: ads,
        ad_user_data: ads,
        ad_personalization: ads,
      });
    }
    if (choice.analytics || choice.ads) this.analytics.load();
  }

  /** gtag() must push the `arguments` object itself, not an array, or GTM ignores the command. */
  private gtag(..._args: unknown[]): void {
    const w = this.doc.defaultView as Window | null;
    if (!w) return;
    w.dataLayer = w.dataLayer || [];
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments);
  }

  private read(): StoredConsent | null {
    try {
      const raw = this.doc.defaultView?.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw) as StoredConsent;
      if (typeof s.analytics !== 'boolean' || typeof s.ads !== 'boolean' || typeof s.at !== 'number') return null;
      if (Date.now() - s.at > CONSENT_MAX_AGE_MS) return null; // ask again after a year
      return s;
    } catch {
      return null; // storage blocked (private mode, settings): just ask again
    }
  }

  private write(s: StoredConsent): void {
    try {
      this.doc.defaultView?.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {
      /* storage blocked: the choice still applies to this visit */
    }
  }

  /** Best effort: remove GA (_ga*) and/or Ads (_gcl*) cookies on this domain and its parent. */
  private deleteGoogleCookies(choice: ConsentChoice): void {
    const prefixes = [...(choice.analytics ? [] : ['_ga']), ...(choice.ads ? [] : ['_gcl'])];
    const host = this.doc.location.hostname;
    const domains = ['', host, '.' + host.split('.').slice(-2).join('.')];
    for (const name of this.doc.cookie.split(';').map((c) => c.split('=')[0].trim())) {
      if (!prefixes.some((p) => name.startsWith(p))) continue;
      for (const d of domains) {
        this.doc.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? '; domain=' + d : ''}`;
      }
    }
    if (!choice.ads) {
      try { this.doc.defaultView?.localStorage.removeItem('_gcl_ls'); } catch { /* ignore */ }
    }
  }
}
