// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { allVersions, localePath } from '../pages.js';
import { navigateFallbackDenylist, precacheIgnores } from '../../../vite.config.js';

const deniesFallback = (pathname) => navigateFallbackDenylist.some((pattern) => pattern.test(pathname));

describe('service worker navigation fallback', () => {
  it('leaves every public page to the network, so app users get the page and not app.html', () => {
    allVersions().forEach(({ page, locale }) => expect(deniesFallback(localePath(page, locale)), localePath(page, locale)).toBe(true));
  });

  it('leaves files and /.well-known/ to the network', () => {
    ['/robots.txt', '/sitemap.xml', '/llms.txt', '/.well-known/ard.json', '/index.html'].forEach((pathname) => expect(deniesFallback(pathname), pathname).toBe(true));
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
