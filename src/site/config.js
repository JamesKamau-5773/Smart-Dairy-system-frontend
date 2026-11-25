/**
 * The one config for the public site: business details and languages. Everything else reads
 * these values: the public pages and their metadata, JSON-LD, and the app's own use of the
 * business name and phone number.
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



/** App routes the public pages link to. They serve app.html (noindex). */
export const APP_PATHS = Object.freeze({
  register: '/register',
  login: '/login',
  demo: '/demo',
});


/** Values that still hold stand-ins. `vite build` warns until the list is empty. */
export const placeholders = ({ site = SITE } = {}) => [
  !site.email && 'SITE.email (empty: no email is shown)',
  'SITE.address',
  'SITE.legalName',
  sameAsUrls(site.sameAs).length === 0 && 'SITE.sameAs',
  'Plan prices',
  'Privacy and Terms pages',
].filter(Boolean);
