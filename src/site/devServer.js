import path from 'node:path';
import { crawlerFiles } from './crawlerFiles.js';
import { findVersion, outputFile } from './pages.js';

/*
 * Routing for `vite` and `vite preview`, the same as vercel.json in production:
 * - the generated crawler files (robots.txt, sitemap.xml, llms.txt, the IndexNow key);
 * - public pages: in dev, index.html rendered for the requested page (sitePlugin reads the
 *   original URL); in preview, the built file (/features/milk-records -> /features/milk-records.html);
 * - /.well-known/* and anything with a file extension: static files, or a 404;
 * - every other page request: the app (app.html).
 */

const isPageRequest = (req) => req.method === 'GET' && Boolean(req.headers.accept?.includes('text/html'));

/**
 * Rewrites req.url for a page request. Exported for tests.
 * @param {{ url: string, method: string, headers: Record<string, string> }} req
 * @param {'dev' | 'preview'} mode
 */
export function routeRequest(req, mode) {
  const pathname = req.url.split('?')[0];
  if (!isPageRequest(req) || pathname.startsWith('/.well-known/') || path.extname(pathname)) return;

  const version = findVersion(pathname);
  if (version) {
    req.url = mode === 'dev' ? '/index.html' : `/${outputFile(version.page, version.locale)}`;
    return;
  }
  req.url = '/app.html';
}

/** Serves a generated crawler file, or returns false. */
function serveCrawlerFile(req, res, files) {
  const fileName = req.url.split('?')[0].slice(1);
  const file = req.method === 'GET' || req.method === 'HEAD' ? files[fileName] : undefined;
  if (!file) return false;
  res.setHeader('Content-Type', file.contentType);
  res.end(req.method === 'HEAD' ? undefined : file.source);
  return true;
}

/**
 * Vite plugin for the dev and preview servers.
 * @param {{ headers?: Array<{ key: string, value: string }> }} options
 *   headers: sent on every preview response (the production security headers and CSP). Not in
 *   dev, where Vite's inline HMR scripts and websocket would trip the CSP.
 */
export function siteDevServer({ headers = [] } = {}) {
  const middleware = (mode) => (req, res, next) => {
    if (mode === 'preview') headers.forEach(({ key, value }) => res.setHeader(key, value));
    if (serveCrawlerFile(req, res, crawlerFiles())) return;
    routeRequest(req, mode);
    next();
  };
  return {
    name: 'maziwa-site-dev-server',
    configureServer(server) {
      server.middlewares.use(middleware('dev'));
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware('preview'));
    },
  };
}
