// The service worker on the production build (phone-mocked): every app route installs it, except a
// buyer's shared statement link (src/lib/sharedStatementRoute.js). The other specs block service
// workers so the API mock can answer; this one allows them and checks only the registration.
import { expect, test } from '@playwright/test';
import { installMockBackend } from './support/mockBackend.js';

test.skip(process.env.E2E_FULL_STACK === '1', 'Checks the production build `vite preview` serves.');
test.use({ serviceWorkers: 'allow' });

const registrations = (page) => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);

test('a shared statement link never installs the service worker', async ({ page }) => {
  await installMockBackend(page);
  await page.goto('/shared/statement/abc123');
  await page.waitForLoadState('networkidle');
  // Give a registration that would happen on load the time to happen.
  await page.waitForTimeout(1500);
  expect(await registrations(page)).toBe(0);
});

test('every other app route installs it, as before', async ({ page }) => {
  await installMockBackend(page);
  await page.goto('/login');
  await expect.poll(() => registrations(page), { timeout: 15_000 }).toBe(1);
});
