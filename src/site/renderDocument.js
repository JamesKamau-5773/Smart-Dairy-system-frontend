import { escapeHtml } from './html.js';
import { headTags } from './metadata.js';
import { preloadPhoto } from './parts/picture.js';
import { renderPage } from './renderPage.js';

// {{TOKEN}}s and <!-- site:... --> markers in index.html, the one template for every public page.
export const TOKENS = ['{{LANG}}', '{{PAGE_ID}}', '{{SKIP_LINK}}'];
export const MARKERS = ['<!-- site:head -->', '<!-- site:preload -->', '<!-- site:page -->'];

const PLACEHOLDER = /\{\{[A-Z_]+\}\}|<!-- site:[a-z]+ -->/g;

/**
 * One public page as a full HTML document, from the index.html template.
 * @param {string} template index.html: the source in dev, Vite's processed copy in a build.
 * @param {ReturnType<typeof import('./content.js').pageContent>} content
 * @param {{ year?: number, preload?: string[], publishedLocales?: readonly string[] }} [options]
 *   `preload`: extra <link rel="preload"> tags (the build adds the fonts, see sitePlugin.js).
 */
export function renderDocument(template, content, { year, preload = [], publishedLocales } = {}) {
  const preloads = [
    ...(content.page.template === 'landing' ? [preloadPhoto(content.heroPhoto)] : []),
    ...preload,
  ];
  const values = {
    '{{LANG}}': escapeHtml(content.lang),
    '{{PAGE_ID}}': escapeHtml(content.page.id),
    '{{SKIP_LINK}}': escapeHtml(content.site.skipLink),
    '<!-- site:head -->': headTags(content, { publishedLocales }),
    '<!-- site:preload -->': preloads.join('\n    '),
    '<!-- site:page -->': renderPage(content, { year }),
  };
  const missing = [...TOKENS, ...MARKERS].filter((placeholder) => !template.includes(placeholder));
  if (missing.length > 0) throw new Error(`index.html is missing ${missing.join(', ')}`);
  // One pass with a replacer function: inserted HTML is never searched again, and `$&`-style
  // sequences in it are kept as written.
  return template.replace(PLACEHOLDER, (placeholder) => {
    if (!(placeholder in values)) throw new Error(`index.html has an unknown placeholder ${placeholder}`);
    return values[placeholder];
  });
}
