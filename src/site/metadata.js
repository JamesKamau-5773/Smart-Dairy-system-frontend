import { DEFAULT_LOCALE, LOCALES, PUBLISHED_LOCALES, SITE } from './config.js';
import { escapeHtml } from './html.js';
import { jsonLdScript } from './jsonLd.js';
import { alternates, isIndexable, pageUrl } from './pages.js';

const INDEX = 'index, follow, max-image-preview:large';
const NOINDEX = 'noindex, nofollow';

const meta = (attr, key, value) => `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`;

/**
 * hreflang links, only when the page has more than one indexable language: every version
 * (itself included) plus x-default for the default language.
 */
const hreflangLinks = (page, publishedLocales) => {
  const versions = alternates(page, publishedLocales);
  if (versions.length < 2) return [];
  const defaultVersion = versions.find((version) => version.locale === DEFAULT_LOCALE) ?? versions[0];
  return [
    ...versions.map(({ locale, href }) => `<link rel="alternate" hreflang="${LOCALES[locale].htmlLang}" href="${escapeHtml(href)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(defaultVersion.href)}" />`,
  ];
};

/**
 * Everything in a public page's <head> that depends on the page and language: title,
 * description, canonical, robots, hreflang, Open Graph, Twitter and JSON-LD. Drafts and
 * unpublished languages are noindex.
 * @param {ReturnType<typeof import('./content.js').pageContent>} content
 * @param {{ publishedLocales?: readonly string[] }} [options]
 */
export const headTags = (content, { publishedLocales = PUBLISHED_LOCALES } = {}) => {
  const { page, locale, meta: text, site } = content;
  const url = pageUrl(page, locale);
  const shareDescription = text.ogDescription ?? text.description;
  const otherLocales = alternates(page, publishedLocales).filter((version) => version.locale !== locale);
  const lines = [
    `<title>${escapeHtml(text.title)}</title>`,
    meta('name', 'description', text.description),
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    meta('name', 'robots', isIndexable(page, locale, publishedLocales) ? INDEX : NOINDEX),
    ...hreflangLinks(page, publishedLocales),
    '',
    '<!-- Open Graph -->',
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', SITE.name),
    meta('property', 'og:locale', LOCALES[locale].ogLocale),
    ...otherLocales.map((version) => meta('property', 'og:locale:alternate', LOCALES[version.locale].ogLocale)),
    meta('property', 'og:url', url),
    meta('property', 'og:title', text.title),
    meta('property', 'og:description', shareDescription),
    meta('property', 'og:image', SITE.ogImage),
    meta('property', 'og:image:width', String(SITE.ogImageSize.width)),
    meta('property', 'og:image:height', String(SITE.ogImageSize.height)),
    meta('property', 'og:image:alt', site.ogImageAlt),
    '',
    '<!-- Twitter -->',
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', text.title),
    meta('name', 'twitter:description', shareDescription),
    meta('name', 'twitter:image', SITE.ogImage),
    meta('name', 'twitter:image:alt', site.ogImageAlt),
    '',
    jsonLdScript(content),
  ];
  // Blank entries separate the groups; they get no indentation.
  return lines.join('\n    ').replace(/\n {4}\n/g, '\n\n');
};
