import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SITE } from '../content/site.config';

export interface SeoData {
  title?: string;
  description?: string;
  path: string;
  image?: string;
  type?: 'website' | 'article';
  /** Optional JSON-LD object(s). */
  jsonLd?: object | object[];
}

/**
 * Sets <title>, description, canonical, Open Graph and JSON-LD per page.
 * Runs during prerender, so every route ships its own tags in static HTML.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly doc = inject(DOCUMENT);

  set(data: SeoData): void {
    const title = data.title ? `${data.title} | ${SITE.name}` : SITE.defaultTitle;
    const description = data.description ?? SITE.defaultDescription;
    const url = SITE.siteUrl + (data.path === '/' ? '/' : data.path);
    const image = SITE.siteUrl + (data.image ?? SITE.ogImage);

    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:type', content: data.type ?? 'website' });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: image });
    this.meta.updateTag({ property: 'og:locale', content: 'ru_RU' });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });

    let link = this.doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.rel = 'canonical';
      this.doc.head.appendChild(link);
    }
    link.href = url;

    this.doc.head.querySelectorAll('script[data-seo-jsonld]').forEach((s) => s.remove());
    if (data.jsonLd) {
      const script = this.doc.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-seo-jsonld', '');
      script.textContent = JSON.stringify(data.jsonLd);
      this.doc.head.appendChild(script);
    }
  }
}

/** LocalBusiness structured data for the home and /consultations pages. */
export const LOCAL_BUSINESS_LD = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  name: `${SITE.name} — Консультант`,
  url: SITE.siteUrl,
  image: SITE.siteUrl + SITE.ogImage,
  description: SITE.defaultDescription,
  priceRange: `€${SITE.priceEur}`,
  areaServed: ['Кишинев', 'Онлайн'],
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'ул. Болгарская 31/А',
    addressLocality: 'Кишинев',
    addressCountry: 'MD',
  },
};
