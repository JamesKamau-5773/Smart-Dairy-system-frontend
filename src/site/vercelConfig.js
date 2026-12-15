/**
 * vercel.json, built from config.js and pages.js. `npm run vercel-config` writes it; a test
 * fails if the committed file is out of date.
 *
 * Node only: used by scripts/vercel-config.js and tests.
 */
import { ENVIRONMENTS, SITE } from './config.js';
import { allVersions, localePath, outputFile } from './pages.js';
import { headersFor, inlineScriptHashes } from './securityHeaders.js';

const PRODUCTION_HOST = new URL(SITE.url).host;

/** Vercel's build: unit tests first, so a failing test stops the deploy (GitHub Actions can be off). */
export const BUILD_COMMAND = 'npx vitest run && npm run build';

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

/**
 * @param {{ indexHtml: string, environments?: typeof ENVIRONMENTS }} options
 *   indexHtml: the public pages' template, for the inline script hashes.
 */
export function buildVercelConfig({ indexHtml, environments = ENVIRONMENTS }) {
  const scriptHashes = inlineScriptHashes(indexHtml);
  const host = [{ type: 'host', value: PRODUCTION_HOST }];
  return {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    buildCommand: BUILD_COMMAND,
    trailingSlash: false,
    headers: [
      // Production host: the production API.
      { source: '/(.*)', has: host, headers: headersFor({ apiOrigin: environments.production.apiOrigin, scriptHashes }) },
      // Every other host (preview deployments, *.vercel.app): the preview API, and never indexed.
      {
        source: '/(.*)',
        missing: host,
        headers: [
          ...headersFor({ apiOrigin: environments.preview.apiOrigin, scriptHashes }),
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ],
    rewrites: [
      ...pageRewrites(),
      { source: APP_REWRITE_SOURCE, destination: '/app.html' },
    ],
  };
}

/** The file's text: two-space JSON with a trailing newline. */
export const vercelJson = (options) => `${JSON.stringify(buildVercelConfig(options), null, 2)}\n`;
