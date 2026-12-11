# raimondaconsulting.com: how the site is built and deployed

A short map of the project. Step-by-step setup instructions are in the [README](../README.md).

## Overview

```
 Visitor ──► Cloudflare Pages (static HTML, CDN)           raimonda-site.pages.dev
               │                                            (raimondaconsulting.com after the domain switch)
               │  booking form (popup) ── POST JSON ──►  Firebase Cloud Function "booking"
               │                                            europe-central2 (Warsaw)
               │                                              ├─ Firestore: bookings, rateLimits
               │                                              └─ notifications: Telegram + Gmail (SMTP)
               └─ Google Tag Manager (only on the real domain, only after cookie consent)
```

| Part | Technology | Where it runs |
|---|---|---|
| Website | Angular 22, standalone components, signals, static prerender | Cloudflare Pages (free plan) |
| Booking API | TypeScript, Cloud Functions 2nd gen (Node 22) | Firebase / Google Cloud, `europe-central2` |
| Database | Firestore (Native mode) | `europe-central2` |
| Secrets | Secret Manager: `BOOKING_NOTIFY_CONFIG` (JSON) | Google Cloud |
| CI/CD | GitHub Actions (`.github/workflows/deploy.yml`) | GitHub, repo `raimonda-consulting/raimonda-site` |

There is no app server. Every page is pre-built HTML. The only live backend is the booking function.

## Repository layout

```
content/articles/          Blog articles, one Markdown file each (turned into TS at build time)
src/
  index.html, styles.scss  Shell page and global styles (colours, buttons, cards, .cta-band)
  app/
    app.ts                 App shell: header, <router-outlet>, footer, sticky button, booking popup, cookie banner
    app.routes.ts          Routes (see below); app.routes.server.ts prerenders all of them
    content/               Editable content: site.config.ts (name, price, address, schedule, nav),
                           services.ts (directions), articles.ts (+ articles.generated.ts, built)
    pages/                 home, about, services, blog, article, consultations, privacy, not-found
    booking/               booking-dialog.ts (popup + BookingLink directive), booking-form.*,
                           slot-picker.ts + slots.ts (day / hour / minute picker)
    core/                  seo.service.ts (title, meta, canonical, JSON-LD), consent.service.ts
                           (Consent Mode v2), analytics.service.ts (GTM + events)
    layout/                header, footer, sticky-cta, cookie-banner
    shared/                icon, sections (consultation info, booking section, separators), ru-date pipe
shared/booking.ts          Booking types + validation, used by BOTH the form and the API
server/notify.ts           Notification senders: Telegram, email (Gmail SMTP or Resend), SMS (Twilio)
firebase/
  firebase.json, .firebaserc
  firestore.rules          Clients cannot read or write directly; only the function does
  firestore.indexes.json   TTL policy on rateLimits.expireAt
  functions/src/           index.ts (the "booking" endpoint), rate-limit.ts (+ tests), smtp.ts
functions/_middleware.ts   Cloudflare Pages Function: adds "noindex" on *.pages.dev
public/                    Images, favicons, robots.txt, _headers (security + caching), _redirects (301s)
scripts/                   setup.ps1 (guided setup), build-articles.mjs, new-article.mjs,
                           postbuild.mjs (clean URLs, 404, sitemap.xml), fetch-assets.mjs, send-test-email.mjs
.github/workflows/         deploy.yml (every push), import-assets.yml (one-off image import)
```

## Pages

| URL | Page | Notes |
|---|---|---|
| `/` | Главная | Hero, intro, "Когда стоит обратиться", consultation info |
| `/about` | Обо мне | |
| `/services` | Направления | Each direction has an anchor (`#semya`, `#razvod`, …) |
| `/blog`, `/blog/<slug>` | Статьи | One real URL per article (built from `content/articles/*.md`) |
| `/consultations` | Консультации | Formats, address, duration, price, how it works; button opens the booking popup |
| `/privacy` | Политика конфиденциальности | **Draft** (`DRAFT = true`): gaps in [brackets] to fill in |
| `/online`, `/contact` | old URLs | 301 to `/consultations` (`public/_redirects`) |
| anything else | 404 page | |

### Booking flow

1. Every "Записаться" link is `<a routerLink="/consultations" fragment="booking" appBooking="…">`. The
   `BookingLink` directive intercepts a normal click and opens the popup (`BookingDialog`). Ctrl/middle-click
   and no-JavaScript visitors still land on `/consultations#booking`. Any URL with `#booking` opens the popup.
2. The visitor picks a day (week strip, 60 days ahead), an hour (0–23, opens at 10–17) and a minute
   (:00 / :15 / :30 / :45), then fills in name, email and phone.
3. The form validates with `shared/booking.ts` and POSTs to the function.
4. The function checks CORS origin, a per-IP attempt limit (5 per 10 min), the honeypot, validation,
   duplicates and a per-IP booking limit (5 per hour) inside one Firestore transaction, saves the booking,
   then sends Telegram + email notifications. Too many requests get HTTP 429 with `Retry-After`.
5. **Off the real domain** (e.g. `*.pages.dev`, localhost) the form does not send anything: it shows a
   "this is a test version of the site" notice with a link to the real site. To test real sending in a
   browser, set `localStorage['booking-live'] = '1'`.

### Cookies and analytics

- Consent Mode v2 (basic): everything is denied by default; GTM is not loaded at all until the visitor
  allows "Статистика" or "Реклама" in the cookie banner.
- GTM loads only on `raimondaconsulting.com` / `www.`. The choice is stored for 12 months and can be changed
  via "Настройки cookie" in the footer; withdrawing consent deletes Google cookies.
- Events: `booking_opened` (with source), `booking_submitted`, page views.

## Build

```
npm start          articles → ng serve (http://localhost:4200)
npm run build      build-articles.mjs → ng build (prerender every route) → postbuild.mjs
```

Output: `dist/raimonda-site/browser`, static files only. `postbuild.mjs` flattens URLs, writes `404.html`
and `sitemap.xml`.

## Deployment

### Website (Cloudflare Pages)

- Every push to GitHub runs `deploy.yml`: `npm ci` → build → typecheck functions → `wrangler pages deploy`.
- `main` → **production**: <https://raimonda-site.pages.dev> (later raimondaconsulting.com).
- Any other branch → preview at `https://<branch>.raimonda-site.pages.dev` (always `noindex`).
- Secrets in GitHub: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

### Booking API (Firebase)

- Deployed by the same workflow, **only from `main`** and only when `firebase/`, `server/` or `shared/`
  change (or when run manually with "deploy_backend"). Before deploying it runs typecheck + unit tests.
- Command: `firebase deploy --only functions,firestore` (project `raimonda-consulting`).
- Secret in GitHub: `FIREBASE_SERVICE_ACCOUNT` (CI service-account key).
- Environment: `firebase/functions/.env.raimonda-consulting` holds `ALLOWED_ORIGINS` and `PREVIEW_HOST_SUFFIX`.
- Notification settings (Telegram bot/chat, Gmail SMTP login + app password, recipient) live in the
  `BOOKING_NOTIFY_CONFIG` secret. Change them with `npm run setup -- -Step notify`; it tests each channel,
  stores a new secret version and redeploys.

### Workflow we use

1. Change things locally and check them at http://localhost:4200.
2. When approved, commit and push to `main`. That deploys to production automatically.
3. There is no staging branch at the moment; a branch push still gives a preview URL if needed.

## Still open

- **Domain**: raimondaconsulting.com DNS is in a Cloudflare account we don't have access to yet. The
  switch is described in README §8.
- **To confirm with the consultant**: real working hours (`site.config.ts → schedule`), response time
  text, and the privacy policy details (then set `DRAFT = false`).
- **GTM**: decide whether Google Ads / remarketing stays; add a `booking_submitted` trigger; remove the
  old click_telegram / viber / whatsapp events.
- Firestore still holds one test booking ("Тест Проверка").

## Costs

Cloudflare Pages: free. Firebase Blaze: ~€0 at this traffic (budget alert set). Telegram and Gmail: free.
