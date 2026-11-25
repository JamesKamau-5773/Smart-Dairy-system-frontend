import { describe, expect, it } from 'vitest';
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

  it('leaves files and non-page requests alone', () => {
    expect(route('/robots.txt')).toBe('/robots.txt');
    expect(route('/sitemap.xml')).toBe('/sitemap.xml');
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
