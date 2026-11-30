import { LOCALES, PUBLISHED_LOCALES, SITE } from './config.js';
import { subscriptionsLive } from './subscriptions.js';

/**
 * The public pages: the one route list. The build renders every page in every language from
 * it, and the sitemap, robots.txt, llms.txt, IndexNow, the Vercel rewrites, the dev server and
 * the service worker's navigation fallback all read it, so adding a page here is the only
 * routing change needed.
 *
 * - `path` is the English address; the Kiswahili one adds LOCALES.sw.pathPrefix (/sw).
 * - `template`: 'landing' (the home page), 'content' (heading, proof points or sections, call to
 *   action) or 'pricing'.
 * - `status`: 'draft' pages are built but noindex and left out of the sitemap, navigation,
 *   llms.txt and IndexNow until they are 'published'. The pricing page is published only while
 *   SUBSCRIPTIONS_LIVE (config.js) is true.
 * - `lastmod` (optional, YYYY-MM-DD): when the page's content last changed, for the sitemap.
 * Titles, descriptions and text are in src/site/copy/pages.<locale>.js, keyed by `id`.
 *
 * @typedef {{ id: string, path: string, template: 'landing' | 'content' | 'pricing', status: 'published' | 'draft', lastmod?: string }} Page
 * @param {{ subscriptionsLive?: boolean }} [options]  Overrides SUBSCRIPTIONS_LIVE, for tests.
 * @returns {readonly Page[]}
 */
export const sitePages = ({ subscriptionsLive: live } = {}) => Object.freeze([
  { id: 'home', path: '/', template: 'landing', status: 'published', lastmod: '2026-11-30' },
  // The outcome pages, in the order of the home page's outcome strip.
  { id: 'milkRecords', path: '/features/milk-records', template: 'content', status: 'published', lastmod: '2026-11-30' },
  { id: 'milkDropAlerts', path: '/features/milk-drop-alerts', template: 'content', status: 'published', lastmod: '2026-11-30' },
  { id: 'milkSafety', path: '/features/milk-safety', template: 'content', status: 'published', lastmod: '2026-11-30' },
  { id: 'milkSales', path: '/features/milk-sales', template: 'content', status: 'published', lastmod: '2026-11-30' },
  { id: 'breedingRecords', path: '/features/breeding-records', template: 'content', status: 'published', lastmod: '2026-11-30' },
  { id: 'farmWorkers', path: '/features/farm-workers', template: 'content', status: 'published', lastmod: '2026-11-30' },
  { id: 'feedPlanning', path: '/features/feed-planning', template: 'content', status: 'draft' },
  { id: 'worksOffline', path: '/features/works-offline', template: 'content', status: 'draft' },
  { id: 'about', path: '/about', template: 'content', status: 'draft' },
  { id: 'pricing', path: '/pricing', template: 'pricing', status: subscriptionsLive(live) ? 'published' : 'draft' },
]);

/** The public pages as the site is built: sitePages() with the configured launch flag. */
export const PAGES = sitePages();

export const LOCALE_CODES = Object.freeze(Object.keys(LOCALES));

/** The page's address in a language: "/", "/sw", "/features/milk-records", "/sw/features/milk-records". */
export const localePath = (page, locale) => {
  const prefix = LOCALES[locale].pathPrefix;
  if (!prefix) return page.path;
  return page.path === '/' ? prefix : `${prefix}${page.path}`;
};

/** Absolute URL on the canonical host. */
export const pageUrl = (page, locale) => `${SITE.url}${localePath(page, locale)}`;

/** The file the build writes: "index.html", "sw.html", "features/milk-records.html", ... */
export const outputFile = (page, locale) => {
  const pathname = localePath(page, locale);
  return pathname === '/' ? 'index.html' : `${pathname.slice(1)}.html`;
};

/** Whether search engines may index this page in this language. */
export const isIndexable = (page, locale, publishedLocales = PUBLISHED_LOCALES) => page.status === 'published' && publishedLocales.includes(locale);

/** Every (page, language) the build renders. */
export const allVersions = (pages = PAGES) => pages.flatMap((page) => LOCALE_CODES.map((locale) => ({ page, locale })));

/** The indexable (page, language) pairs, for the sitemap, llms.txt, robots.txt and IndexNow. */
export const indexableVersions = ({ pages = PAGES, publishedLocales = PUBLISHED_LOCALES } = {}) => allVersions(pages)
  .filter(({ page, locale }) => isIndexable(page, locale, publishedLocales));

/** The page's indexable versions in every language (hreflang alternates), English first. */
export const alternates = (page, publishedLocales = PUBLISHED_LOCALES) => LOCALE_CODES
  .filter((locale) => isIndexable(page, locale, publishedLocales))
  .map((locale) => ({ locale, href: pageUrl(page, locale) }));

/** The (page, language) served at a pathname, or null. Ignores a query, a hash and a trailing slash. */
export const findVersion = (pathname, pages = PAGES) => {
  const clean = pathname.split(/[?#]/)[0].replace(/(.)\/+$/, '$1');
  return allVersions(pages).find(({ page, locale }) => localePath(page, locale) === clean) ?? null;
};

/** The home page in a language, for the logo link and the header's section links. */
export const homePath = (locale) => localePath(PAGES.find((page) => page.path === '/'), locale);