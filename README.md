# raimondaconsulting.com: Angular + Cloudflare Pages + Firebase

Replacement for the Lovable / Supabase site. Same content and design, plus:

- **Static prerendered pages**: each URL ships its own HTML, title, description and canonical tag (SEO).
- **Articles at real URLs** (`/blog/<slug>`) instead of pop-ups, plus an auto-generated `sitemap.xml` and a real 404 page.
- **Booking API on Firebase** (Cloud Functions 2nd gen + Firestore) in **`europe-central2` (Warsaw)**, the closest Google Cloud region to Chișinău.
- **Notifications**: Telegram, email and/or SMS, switched on by config, with no code changes.
- **Spam protection**: honeypot, per-IP limits (5 requests per 10 minutes, 5 bookings per hour), a CORS allow-list,
  and optional Cloudflare Turnstile. Limits live in `firebase/functions/src/rate-limit.ts`; the counters
  (`rateLimits` in Firestore) delete themselves via a TTL policy.
- **GTM** loads only on the real domain. `*.pages.dev` test URLs are served with `noindex`.
- **Deploy on every commit** via GitHub Actions: `main` goes to production, other branches get preview URLs.

```
content/articles/        blog articles, one Markdown file each (built into the app at build time)
src/app/                 Angular app (content/, pages/, booking/, core/, layout/, shared/)
shared/booking.ts        validation + types used by BOTH the form and the API
server/notify.ts         Telegram / Email (Gmail SMTP or Resend) / SMS (Twilio) senders
firebase/                Firebase project: functions/, firestore.rules, firestore.indexes.json
functions/_middleware.ts Cloudflare Pages: adds noindex on *.pages.dev
.github/workflows/       deploy.yml (on every push), import-assets.yml (one-off)
scripts/                 setup.ps1 (guided setup), build-articles.mjs, new-article.mjs,
                         fetch-assets.mjs, postbuild.mjs (flatten URLs, 404, sitemap)
```

## Costs

| Service | Plan | Expected cost |
|---|---|---|
| Cloudflare Pages | Free | €0 |
| Firebase | **Blaze** (pay-as-you-go, card required for Cloud Functions) | ~€0. Under 1000 bookings/month is far inside the free quota. Container image storage for the function costs cents/month at most. |
| Telegram | | free |
| Resend email | Free tier | €0 |
| Twilio SMS | | paid per message (optional) |

Set a **budget alert** (e.g. €5) in Google Cloud Billing so a surprise can't happen.

---

## Quick start: guided setup (recommended)

Sections 1–5 below are automated by one script. It checks each step, skips what's already done, and opens the
right page when you need to click something (Blaze plan, Cloudflare API token). Re-running it after a failure is safe.

```powershell
npm run setup                      # everything: tools, Firebase, CI key, Cloudflare, images, first deploy
npm run setup -- -Step notify      # later: Telegram booking alerts (finds the chat id for you)
npm run setup -- -Step cloudflare  # or any single step: tools, firebase, ci, cloudflare, images, deploy
```

It needs Node 22+, git, the GitHub CLI (`gh`) and PowerShell 7. The Google Cloud SDK (`gcloud`) is optional;
with it the script also checks billing and creates the CI deploy key for you. Secrets you type go straight to
GitHub or Firebase and are never written into the repo. The manual steps below say what the script does, if you'd
rather click through them yourself.

## 1. One-time setup: Firebase (≈15 min)

1. Create a project at <https://console.firebase.google.com>. Use the id **`raimonda-consulting`**, or another one and update it in both
   `firebase/.firebaserc` and `src/app/content/site.config.ts → bookingApiUrl`.
2. Upgrade the project to **Blaze** (⚙ → Usage and billing), and set a budget alert.
3. **Firestore → Create database → Native mode → location `europe-central2 (Warsaw)`**. The location can't be changed later.
4. On your PC, from the repo root:
   ```bash
   npm i -g firebase-tools
   firebase login
   cd firebase
   echo {} > notify-config.json            # start with no channels (git-ignored)
   firebase functions:secrets:set BOOKING_NOTIFY_CONFIG --data-file notify-config.json
   cd functions && npm install && cd ..
   firebase deploy --only functions,firestore
   ```
   The first deploy enables the needed Google APIs and asks about an image cleanup policy. Answer **yes**, keeping 1 day.
5. Check the function URL it prints: `https://europe-central2-<project>.cloudfunctions.net/booking`.

## 2. One-time setup: notifications

**Easiest:** `npm run setup -- -Step notify` walks through Telegram and email (Resend), sends a test message on
each channel, stores the settings in the secret and redeploys. Re-run it to change recipients. The manual way:

Put the channels you want into `firebase/notify-config.json`:

```json
{
  "TELEGRAM_BOT_TOKEN": "123456:ABC...",
  "TELEGRAM_CHAT_ID": "123456789",

  "RESEND_API_KEY": "re_...",
  "EMAIL_FROM": "Сайт <booking@raimondaconsulting.com>",
  "EMAIL_TO": "owner@example.com",

  "TWILIO_ACCOUNT_SID": "AC...",
  "TWILIO_AUTH_TOKEN": "...",
  "TWILIO_FROM": "+1...",
  "SMS_TO": "+37369...",

  "TURNSTILE_SECRET_KEY": "",
  "IP_SALT": "any-random-string"
}
```

Leave out any channel you don't use. Separate several recipients with commas. Then run:

```bash
cd firebase
firebase functions:secrets:set BOOKING_NOTIFY_CONFIG --data-file notify-config.json
firebase deploy --only functions      # the function picks up the new secret version
```

**Telegram (free, recommended):**
1. In Telegram, open **@BotFather** → `/newbot` → copy the token.
2. The consultant sends any message to the new bot.
3. Open `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy `message.chat.id`.

**Email** needs a domain verified in Resend, so it works fully only once the domain exists.
**SMS** goes through Twilio, which charges per message. Check Twilio's sender rules for Moldova.

## 3. One-time setup: Cloudflare

1. Account ID: Cloudflare dashboard → any page → right sidebar → **Account ID**.
2. API token: **My Profile → API Tokens → Create token → Custom**, permission **Account · Cloudflare Pages · Edit**.

The Pages project `raimonda-site` is created automatically by the first workflow run.

## 4. GitHub Actions secrets

Repo → **Settings → Secrets and variables → Actions**:

| Secret | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | token from §3 |
| `CLOUDFLARE_ACCOUNT_ID` | account id from §3 |
| `FIREBASE_SERVICE_ACCOUNT` | JSON key (see below) |

Optional **variable** `FIREBASE_PROJECT_ID`, if the project id isn't `raimonda-consulting`.

**Service account for backend deploys:** Google Cloud console → IAM → Service accounts → Create `github-deploy`, with these roles:
*Firebase Admin*, *Cloud Functions Admin*, *Cloud Run Admin*, *Service Account User*,
*Artifact Registry Administrator*, *Secret Manager Viewer*, *Cloud Build Editor*.
Then go to Keys → Add key → JSON, and paste the whole file into the secret. Delete the file afterwards.

Until the secrets are set, the workflow still builds and tests, then **skips the deploy with a warning** instead of failing.

## 5. Images (one time)

The photos are still on the old site. In GitHub go to **Actions → "Import assets from old site" → Run workflow**.
It downloads the 15 photos and the favicons, commits them to `public/`, and starts a deploy.
Locally you can do the same with `npm run fetch-assets`.

## 6. Day-to-day

- **Push to `main`**: the site deploys to production (`https://raimonda-site.pages.dev`). The backend deploys too if `firebase/`, `server/` or `shared/` changed.
- **Push any other branch**: you get a preview at `https://<branch>.raimonda-site.pages.dev`. Send it to the client for review.
- **Manual run**: Actions → Deploy → Run workflow. Tick "deploy backend" to force a backend deploy.

**Bookings**: Firebase console → Firestore → `bookings`. Each document has the client data, `status`, and `notifyStatus` (e.g. `telegram:ok,email:fail`).
**Logs**: Firebase console → Functions → booking → Logs, or `firebase functions:log`.

## 7. Local development

```bash
npm install
npm run fetch-assets
npm start                       # http://localhost:4200 with draft articles; edits to content/articles reload live.
                                # The booking form posts to the deployed Firebase function.
```

## 8. Switching the domain (when ready)

1. Check production on `raimonda-site.pages.dev` with the client: all pages, a real booking, and that the notification arrives.
2. Before switching, lower the DNS TTL at the current registrar.
3. In Cloudflare Pages → raimonda-site → **Custom domains**, add `raimondaconsulting.com` and `www.raimondaconsulting.com`, then follow the DNS steps.
4. Remove the domain from the Lovable project.
5. In GTM, point the Ads conversion trigger to the **custom event `booking_submitted`**. SPA navigations push `page_view_spa`.
6. Submit `https://raimondaconsulting.com/sitemap.xml` in Google Search Console.
7. Export any old bookings from Lovable/Supabase if needed, then shut it down.

The CORS allow-list already includes the domain. To change it, set the `ALLOWED_ORIGINS` param (see `firebase/functions/src/index.ts`).

## 9. Editing content

- **Articles** are Markdown files in [`content/articles/`](content/articles/README.md), one file per article.
  `npm run new-article -- "Заголовок"` creates a draft; they can also be added straight on GitHub in the browser.
  Push to `main`, and the page, the blog listing and the sitemap update automatically. Full guide: [content/articles/README.md](content/articles/README.md).
- **Price**: `shared/booking.ts → PRICE_EUR` (the form and the API both use it).
- **Address, GTM ID, production hostnames, API URL**: `src/app/content/site.config.ts`.
- **Services and home-page cards**: `src/app/content/services.ts`. Other page text is in `src/app/pages/`.
