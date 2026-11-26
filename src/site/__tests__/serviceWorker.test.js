// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { allVersions, localePath } from '../pages.js';
import { navigateFallbackDenylist, precacheIgnores } from '../../../vite.config.js';
import { isSharedStatementPath } from '../../lib/sharedStatementRoute.js';

const deniesFallback = (pathname) => navigateFallbackDenylist.some((pattern) => pattern.test(pathname));

describe('service worker navigation fallback', () => {
  it('leaves every public page to the network, so app users get the page and not app.html', () => {
    allVersions().forEach(({ page, locale }) => expect(deniesFallback(localePath(page, locale)), localePath(page, locale)).toBe(true));
  });

  it('leaves files and /.well-known/ to the network', () => {
    ['/robots.txt', '/sitemap.xml', '/llms.txt', '/.well-known/ard.json', '/index.html'].forEach((pathname) => expect(deniesFallback(pathname), pathname).toBe(true));
  });

  it('leaves a shared statement to the network, and the page never registers the worker', () => {
    expect(deniesFallback('/shared/statement/abc123')).toBe(true);
    expect(isSharedStatementPath('/shared/statement/abc123')).toBe(true);
    ['/dashboard', '/finance/customers/7', '/shared'].forEach((pathname) => expect(isSharedStatementPath(pathname), pathname).toBe(false));
  });

  it('still answers app routes with app.html offline', () => {
    ['/app', '/dashboard', '/operations/animal/12', '/features'].forEach((pathname) => expect(deniesFallback(pathname), pathname).toBe(false));
  });

  it('precaches no public page but the home page', () => {
    expect(precacheIgnores).toContain('sw.html');
    expect(precacheIgnores).toContain('features/milk-records.html');
    expect(precacheIgnores).not.toContain('index.html');
  });
});
