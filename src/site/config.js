/**
 * The one config for the deployed site: business details, languages, the API address per
 * environment and the IndexNow key. Everything else reads these values: the public pages and
 * their metadata, JSON-LD, robots.txt, sitemap.xml, llms.txt, the security headers in
 * vercel.json, the API address the app is built with, and the app's own use of the business
 * name and phone number.
 *
 * Plain data only: the app bundle imports this file too.
 */

/**
 * Social profile URLs for JSON-LD `sameAs`. Fill in the ones that exist; empty slots are left out.
 * @type {Record<'facebook' | 'x' | 'linkedin' | 'youtube' | 'instagram' | 'tiktok', string>}
 */
const SAME_AS = {
  facebook: '',
  x: '',
  linkedin: '',
  youtube: '',
  instagram: '',
  tiktok: '',
};

export const SITE = {
  name: 'Maziwa Smart',
  // Other ways people write the name (the domain's spelling), so search engines tie them to
  // this site and not to other products called Maziwa. JSON-LD alternateName.
  alternateNames: ['MaziwaSmart'],
  legalName: 'Maziwa Smart', // TODO: registered company name
  url: 'https://www.maziwasmart.co.ke', // the one canonical host; the bare domain redirects here (Vercel domain settings)
  logo: 'https://www.maziwasmart.co.ke/brand/icon-512.png',
  ogImage: 'https://www.maziwasmart.co.ke/brand/og-image.png',
  ogImageSize: { width: 1920, height: 1008 },
  phone: '+254 758 763 260', // international format for tel: links and JSON-LD
  phoneDisplay: '0758 763 260',
  whatsapp: '254758763260', // international format, digits only (used in wa.me links)
  // The public business email. Empty: the footer email card and the JSON-LD email are left out.
  email: '',
  address: {
    locality: 'Nairobi', // TODO
    region: 'Nairobi County', // TODO
    country: 'KE',
    display: 'Nairobi, Kenya', // shown in the top bar and footer, the same in both languages
  },
  sameAs: SAME_AS,
};

/** Filled-in social profile URLs, in slot order. */
export const sameAsUrls = (sameAs = SITE.sameAs) => Object.values(sameAs).filter(Boolean);

/**
 * Languages of the public pages. English lives at the root, Kiswahili under /sw.
 * `htmlLang` matches the app's src/i18n/locale.js; `ogLocale` is the Open Graph form.
 */
export const LOCALES = Object.freeze({
  en: { htmlLang: 'en-KE', ogLocale: 'en_KE', name: 'English', pathPrefix: '' },
  sw: { htmlLang: 'sw-KE', ogLocale: 'sw_KE', name: 'Kiswahili', pathPrefix: '/sw' },
});
export const DEFAULT_LOCALE = 'en';

/**
 * Languages search engines may index. A language not listed here is built (so it can be
 * reviewed) but is noindex and left out of the sitemap, hreflang, llms.txt and navigation.
 * Kiswahili joins once a native speaker has reviewed the `// REVIEW` strings in src/site/copy/.
 */
export const PUBLISHED_LOCALES = Object.freeze(['en']);

/**
 * The API each deployment calls. The app is built with this address (vite.config.js), and the
 * Content-Security-Policy in vercel.json allows exactly this address, so the two can't drift.
 *
 * - production: Vercel production deployments (www.maziwasmart.co.ke).
 * - preview: every other Vercel deployment. Must never be the production API: the build stops if
 *   it is. Left empty, the public pages work and every app route shows "No API in preview
 *   builds", with no call to any API.
 * - local: `vite` and `vite preview`. VITE_API_BASE_URL can override it here, for the e2e mock
 *   or a backend on another port.
 */
export const ENVIRONMENTS = Object.freeze({
  production: { apiOrigin: 'https://api.maziwasmart.co.ke' },
  preview: { apiOrigin: null }, // TODO: a staging API, e.g. 'https://api-staging.maziwasmart.co.ke'
  local: { apiOrigin: 'http://localhost:5000' },
});

/**
 * Image hosts the app shows pictures from, in every environment: cow photos are stored on
 * Cloudinary by the backend (backend/app/services/media_storage.py). Allowed by the CSP.
 */
export const MEDIA_ORIGINS = Object.freeze(['https://res.cloudinary.com']);

/**
 * Where browsers send Content-Security-Policy violation reports (an absolute https URL), or ''
 * for none. When set, the report-only policy in vercel.json carries report-uri and report-to,
 * so violations from real traffic can be reviewed before the policy is enforced. Run
 * `npm run vercel-config` after changing it.
 */
export const CSP_REPORT_URI = '';

/** App routes the public pages link to. They serve app.html (noindex). */
export const APP_PATHS = Object.freeze({
  register: '/register',
  login: '/login',
  demo: '/demo',
});

/**
 * IndexNow key (https://www.indexnow.org). Public by design: the build serves it at
 * /<key>.txt, and `npm run indexnow` sends it with the URLs to submit.
 */
export const INDEXNOW_KEY = 'b461eec5ca7c155b05cb341b51781483';

/**
 * Whether subscriptions have launched: the one switch for every public mention of the trial,
 * prices and payment.
 *
 * - false: calls to action read "Create your farm"; the pricing page and the FAQ answers about
 *   cost and payment are drafts (built, noindex, left out of navigation, the sitemap and
 *   llms.txt); no trial or price wording appears on any other page.
 * - true: calls to action offer the free trial; the pricing page and those answers go live.
 *
 * Set it to true only when the backend's SUBSCRIPTION_LAUNCH_DATE is set and payments work
 * (docs/production-checklist.md), then run `npm run indexnow`.
 */
export const SUBSCRIPTIONS_LIVE = false;

/**
 * Subscription prices in KES and the trial, as the backend charges them
 * (backend app/services/subscription_prices.py and subscription_status.py). Every tier has
 * every feature; the backend picks the tier from the farm's active animals when payment is due.
 * The public pages show only these values: no price is written in the copy.
 *
 * `founding.endsOn` (YYYY-MM-DD, the backend's launch day + 60 days): the founding offer shows on
 * the pricing page while the build day is on or before it. Empty: the offer is not shown. The
 * site is static, so redeploy after that day for the offer to disappear.
 */
export const PRICING = Object.freeze({
  trialDays: 30,
  tiers: Object.freeze([
    Object.freeze({ id: 'small', minCows: 1, maxCows: 10, monthly: 1500, yearly: 15000 }),
    Object.freeze({ id: 'growing', minCows: 11, maxCows: 30, monthly: 2500, yearly: 25000 }),
    Object.freeze({ id: 'large', minCows: 31, maxCows: null, monthly: 4000, yearly: 40000 }),
  ]),
  founding: Object.freeze({ endsOn: '', farmCap: 100, joinWithinDays: 60, freeDays: 60, priceLockMonths: 12 }),
});

/** Values that still hold stand-ins. `vite build` warns until the list is empty. */
export const placeholders = ({ site = SITE, environments = ENVIRONMENTS } = {}) => [
  !site.email && 'SITE.email (empty: no email is shown)',
  'SITE.address',
  'SITE.legalName',
  sameAsUrls(site.sameAs).length === 0 && 'SITE.sameAs',
  !environments.preview.apiOrigin && 'ENVIRONMENTS.preview.apiOrigin (preview app routes show "No API" until it is set)',
  'Privacy and Terms pages',
].filter(Boolean);
