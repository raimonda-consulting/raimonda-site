import { PRICE_EUR, TIMEZONE } from '../../../shared/booking';

/**
 * Central site configuration. Edit here, not in components.
 */
export const SITE = {
  name: 'Раймонда Шахрай',
  /** Canonical production origin (no trailing slash). Used for canonical URLs, OG tags and sitemap. */
  siteUrl: 'https://raimondaconsulting.com',
  defaultTitle: 'Раймонда Шахрай — Консультант | Кишинев & Онлайн',
  defaultDescription:
    'Консультации по сложным жизненным ситуациям и важным решениям. Более 30 лет практики. Кишинев и онлайн.',
  ogImage: '/images/og-image.jpg',

  /** Google Tag Manager container (GA4 + Google Ads are configured inside GTM). */
  gtmId: 'GTM-KPH4XK4Z',
  /**
   * GTM loads ONLY on these hostnames, so testing on *.pages.dev does not
   * pollute analytics or fire Ads conversions.
   */
  productionHosts: ['raimondaconsulting.com', 'www.raimondaconsulting.com'],

  /**
   * Booking API (Cloud Function in europe-central2 / Warsaw).
   * Must match the project id in firebase/.firebaserc.
   */
  bookingApiUrl: 'https://europe-central2-raimonda-consulting.cloudfunctions.net/booking',

  /** Optional Cloudflare Turnstile site key. Leave empty to disable the widget. */
  turnstileSiteKey: '',

  /** Price is defined once in shared/booking.ts (the server validates it too). */
  priceEur: PRICE_EUR,
  timezone: TIMEZONE,
  address: { street: 'ул. Болгарская 31/А', city: 'Кишинев, Молдова' },
  yearsOfPractice: 30,
} as const;

export const NAV = [
  { path: '/', label: 'Главная' },
  { path: '/about', label: 'Обо мне' },
  { path: '/services', label: 'Направления' },
  { path: '/online', label: 'Онлайн' },
  { path: '/blog', label: 'Статьи' },
  { path: '/contact', label: 'Контакты' },
] as const;
