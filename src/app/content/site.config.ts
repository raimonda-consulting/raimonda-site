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
  /** Shown next to the header "Записаться" button and in the booking popup. TODO: confirm with the consultant. */
  responseTime: 'ответ в течение дня',
  timezone: TIMEZONE,
  /**
   * Times offered in the booking form (Chișinău time, 24h). PLACEHOLDER: replace with the consultant's
   * real hours. Bookings are requests: the consultant still confirms the time personally.
   */
  schedule: {
    /** Bookable weekdays (1 = Monday ... 6 = Saturday, 0 = Sunday). */
    days: [1, 2, 3, 4, 5] as readonly number[],
    /** Start hours that can be chosen (inclusive). 0-23 = any time, like the original free time field. */
    hours: { from: 0, to: 23 },
    /** The main hours: the hour strip opens here; hours outside it are shown lighter (still bookable). */
    mainHours: { from: 10, to: 17 },
    /** Minutes within each hour that can be chosen: [0, 15, 30, 45] = quarter hours, [0, 30] = half hours. */
    minutes: [0, 15, 30, 45] as readonly number[],
    /** How many calendar days ahead can be booked, counting today (~2 months). */
    daysAhead: 60,
    /** Today's times are offered only if they are at least this far away. */
    minLeadMinutes: 120,
  },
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
