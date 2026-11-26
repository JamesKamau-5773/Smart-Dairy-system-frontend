// A preview build with no API (ENVIRONMENTS.preview.apiOrigin empty in src/site/config.js),
// run by `npm run test:e2e:preview`: the public pages work, and every app route shows one
// "No API in preview builds" screen without calling any API or leaving the site.
import { expect, test } from '@playwright/test';
import { previewCopy as en } from '../src/i18n/preview.en.js';
import { previewCopy as sw } from '../src/i18n/preview.sw.js';

const APP_ROUTES = ['/app', '/login', '/register', '/demo', '/dashboard', '/operations/herd', '/finance/ledger', '/profile', '/shared/statement/abc', '/no-such-page'];

// Every request the page makes that isn't this site's own static files.
function watchRequests(page, baseURL) {
  const foreign = [];
  const origin = new URL(baseURL).origin;
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return;
    if (url.origin !== origin || url.pathname.startsWith('/api/')) foreign.push(request.url());
  });
  return foreign;
}

test('every app route shows the no-API screen and calls no API', async ({ page, baseURL }) => {
  const foreign = watchRequests(page, baseURL);
  for (const route of APP_ROUTES) {
    const response = await page.goto(route);
    expect(response.headers()['content-security-policy-report-only'], route).toContain("connect-src 'self';");
    await expect(page.getByRole('heading', { level: 1, name: en.title }), route).toBeVisible();
    await expect(page.getByRole('link', { name: en.home })).toHaveAttribute('href', '/');
    await page.waitForLoadState('networkidle');
  }
  expect(foreign).toEqual([]);
});

test('it is in Kiswahili for a visitor who chose Kiswahili', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('maziwa.locale', 'sw'));
  await page.goto('/login');
  await expect(page.getByRole('heading', { level: 1, name: sw.title })).toBeVisible();
});

test('the public pages work as usual', async ({ page, baseURL }) => {
  const foreign = watchRequests(page, baseURL);
  for (const route of ['/', '/sw', '/features/milk-records']) {
    expect((await page.goto(route)).status(), route).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1, name: en.title })).toHaveCount(0);
  }
  expect(foreign).toEqual([]);
});
