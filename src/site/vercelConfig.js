/**
 * vercel.json, built from pages.js. `npm run vercel-config` writes it; a test fails if the
 * committed file is out of date.
 *
 * Node only: used by scripts/vercel-config.js and tests.
 */
import { allVersions, localePath, outputFile } from './pages.js';

/**
 * Every path not served by a file or a public page is the app (app.html), except
 * /.well-known/* and paths that end in a file extension: those 404 when the file doesn't
 * exist, so probes such as /llms.txt or /.well-known/ard.json get a real "not found" instead of
 * the app's HTML. No app route has a dot in its last segment.
 */
export const APP_REWRITE_SOURCE = '/((?!\\.well-known/)(?!.*\\.[A-Za-z0-9]+$).+)';

/** Public pages: /features/milk-records -> /features/milk-records.html, /sw -> /sw.html. */
const pageRewrites = () => allVersions()
  .filter(({ page, locale }) => localePath(page, locale) !== '/')
  .map(({ page, locale }) => ({ source: localePath(page, locale), destination: `/${outputFile(page, locale)}` }));

/** Rewrites: each public page to its file, then every other path to the app. */
export function buildVercelConfig() {
  return {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    trailingSlash: false,
    rewrites: [
      ...pageRewrites(),
      { source: APP_REWRITE_SOURCE, destination: '/app.html' },
    ],
  };
}

/** The file's text: two-space JSON with a trailing newline. */
export const vercelJson = () => `${JSON.stringify(buildVercelConfig(), null, 2)}\n`;
