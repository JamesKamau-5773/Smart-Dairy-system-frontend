import path from 'node:path';
import { findVersion, outputFile } from './pages.js';

/*
 * Routing for `vite` and `vite preview`, the same as vercel.json in production:
 * - public pages: in dev, index.html rendered for the requested page (sitePlugin reads the
 *   original URL); in preview, the built file (/features/milk-records -> /features/milk-records.html);
 * - anything with a file extension: static files, or a 404;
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
  if (!isPageRequest(req) || path.extname(pathname)) return;

  const version = findVersion(pathname);
  if (version) {
    req.url = mode === 'dev' ? '/index.html' : `/${outputFile(version.page, version.locale)}`;
    return;
  }
  req.url = '/app.html';
}

/** Vite plugin for the dev and preview servers. */
export function siteDevServer() {
  const middleware = (mode) => (req, _res, next) => {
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
