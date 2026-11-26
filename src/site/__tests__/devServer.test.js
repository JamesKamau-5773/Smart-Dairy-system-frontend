import { describe, expect, it, vi } from 'vitest';
import { INDEXNOW_KEY_FILE } from '../crawlerFiles.js';
import { routeRequest, siteDevServer } from '../devServer.js';

const route = (url, mode = 'preview', { method = 'GET', accept = 'text/html,application/xhtml+xml' } = {}) => {
  const req = { url, method, headers: { accept } };
  routeRequest(req, mode);
  return req.url;
};


describe('dev and preview routing (mirrors vercel.json)', () => {
  it('serves every public page from its built file in preview', () => {
    expect(route('/')).toBe('/index.html');
    expect(route('/sw')).toBe('/sw.html');
    expect(route('/features/milk-records')).toBe('/features/milk-records.html');
    expect(route('/sw/features/milk-records?ref=x')).toBe('/sw/features/milk-records.html');
    expect(route('/about/')).toBe('/about.html');
  });

  it('renders public pages from index.html in dev', () => {
    expect(route('/features/feed-planning', 'dev')).toBe('/index.html');
    expect(route('/sw', 'dev')).toBe('/index.html');
  });

  it('serves the SPA shell for app routes', () => {
    expect(route('/app')).toBe('/app.html');
    expect(route('/dashboard')).toBe('/app.html');
    expect(route('/operations/animal/12?tab=milk')).toBe('/app.html');
    expect(route('/features/unknown')).toBe('/app.html');
  });

  it('leaves files, /.well-known/ and non-page requests alone, so missing ones 404', () => {
    expect(route('/robots.txt')).toBe('/robots.txt');
    expect(route('/llms.txt')).toBe('/llms.txt');
    expect(route('/.well-known/ard.json')).toBe('/.well-known/ard.json');
    expect(route('/.well-known/anything')).toBe('/.well-known/anything');
    expect(route('/src/main.jsx', 'dev', { accept: '*/*' })).toBe('/src/main.jsx');
    expect(route('/dashboard', 'preview', { method: 'POST' })).toBe('/dashboard');
  });
});

describe('dev server plugin', () => {
  it('routes requests on both the dev and the preview server', () => {
    for (const hook of ['configureServer', 'configurePreviewServer']) {
      let middleware;
      siteDevServer()[hook]({ middlewares: { use: (fn) => { middleware = fn; } } });
      const req = { url: '/features/milk-records', method: 'GET', headers: { accept: 'text/html' } };
      let called = false;
      middleware(req, {}, () => { called = true; });
      expect(called).toBe(true);
      expect(req.url).toBe(hook === 'configureServer' ? '/index.html' : '/features/milk-records.html');
    }
  });
});

describe('generated files', () => {
  it('serves robots.txt, sitemap.xml, llms.txt and the IndexNow key', () => {
    let middleware;
    siteDevServer().configurePreviewServer({ middlewares: { use: (fn) => { middleware = fn; } } });
    for (const [file, type] of [['robots.txt', 'text/plain'], ['sitemap.xml', 'application/xml'], ['llms.txt', 'text/plain'], [INDEXNOW_KEY_FILE, 'text/plain']]) {
      const res = { headers: {}, setHeader(key, value) { this.headers[key] = value; }, end(body) { this.body = body; } };
      const next = vi.fn();
      middleware({ url: `/${file}`, method: 'GET', headers: { accept: 'text/html' } }, res, next);
      expect(next).not.toHaveBeenCalled();
      expect(res.headers['Content-Type']).toContain(type);
      expect(res.body.length).toBeGreaterThan(10);
    }
  });
});

describe('security headers', () => {
  const middlewareFor = (hook, headers) => {
    let middleware;
    siteDevServer({ headers })[hook]({ middlewares: { use: (fn) => { middleware = fn; } } });
    return middleware;
  };

  it('sends the production headers on every preview response', () => {
    const res = { headers: {}, setHeader(key, value) { this.headers[key] = value; } };
    const next = vi.fn();
    middlewareFor('configurePreviewServer', [{ key: 'X-Frame-Options', value: 'DENY' }])({ url: '/dashboard', method: 'GET', headers: { accept: 'text/html' } }, res, next);
    expect(res.headers['X-Frame-Options']).toBe('DENY');
    expect(next).toHaveBeenCalledOnce();
  });

  it('sends no headers in dev, where the CSP would block Vite\'s HMR', () => {
    const res = { headers: {}, setHeader(key, value) { this.headers[key] = value; } };
    middlewareFor('configureServer', [{ key: 'X-Frame-Options', value: 'DENY' }])({ url: '/', method: 'GET', headers: { accept: 'text/html' } }, res, vi.fn());
    expect(res.headers).toEqual({});
  });
});
