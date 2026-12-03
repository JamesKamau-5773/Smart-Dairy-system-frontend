// Content-Security-Policy check (phone-mocked). `vite preview` sends the same report-only policy
// as vercel.json, built for the mock API origin. This walks every public page and the app's main
// routes, including a Cloudinary cow photo, a blob: PDF preview and the Google sign-in round
// trip, and fails on any violation the policy reports. Nothing leaves the machine: the API,
// Cloudinary and Google's redirect are all answered here.
import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { MOCK_API_ORIGIN } from '../playwright.config.js';
import { allVersions, localePath } from '../src/site/pages.js';
import { installMockBackend } from './support/mockBackend.js';

test.skip(process.env.E2E_FULL_STACK === '1', 'Checks the policy `vite preview` sends; full-stack runs point elsewhere.');

// 1x1 transparent PNG, and the smallest valid PDF.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const PDF = Buffer.from('%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 3 3]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
const PHOTO_URL = 'https://res.cloudinary.com/maziwa-e2e/image/upload/cow-7.jpg';
const COW = { id: 7, name: 'Malkia', tag_id: 'KE-007', ear_tag: 'KE-007', species: 'cattle', breed: 'Friesian', sex: 'female', status: 'active', photo_url: PHOTO_URL };

const violations = [];

// Every violation the browser reports, from the moment each document starts.
async function watchPolicy(page) {
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.__cspViolations.push({
        directive: event.effectiveDirective,
        blocked: event.blockedURI,
        source: event.sourceFile,
        line: event.lineNumber,
        sample: event.sample,
      });
    });
  });
}

async function collect(page, step) {
  const found = await page.evaluate(() => window.__cspViolations ?? []).catch(() => []);
  found.forEach((violation) => violations.push({ step, page: new URL(page.url()).pathname, ...violation }));
}

// Scrolls through the page so lazy images load, then waits for the network to settle.
async function settle(page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((resolve) => { setTimeout(resolve, 60); });
    }
  });
  await page.waitForLoadState('networkidle');
}

test.afterAll(() => {
  fs.mkdirSync('test-results', { recursive: true });
  fs.writeFileSync('test-results/csp-violations.json', `${JSON.stringify(violations, null, 2)}\n`);
});

test.describe('Content-Security-Policy (report-only)', () => {
  // One worker, so test-results/csp-violations.json lists every violation from the run.
  test.describe.configure({ mode: 'serial' });

  test('public pages report no violations', async ({ page }) => {
    await watchPolicy(page);
    for (const { page: item, locale } of allVersions()) {
      const pathname = localePath(item, locale);
      const response = await page.goto(pathname);
      expect(response.status(), pathname).toBe(200);
      expect(response.headers()['content-security-policy-report-only'], pathname).toContain("default-src 'self'");
      expect(await page.locator('h1').count(), pathname).toBe(1);
      await settle(page);
      // The feature tabs and the live-demo button, on the home page.
      if (item.template === 'landing') await page.getByRole('tab').nth(2).click();
      await collect(page, `public ${pathname}`);
    }
    expect(violations.filter((violation) => violation.step.startsWith('public'))).toEqual([]);
  });

  test('crawler files are served and probes get a real 404', async ({ request }) => {
    for (const file of ['/robots.txt', '/sitemap.xml', '/llms.txt']) {
      const response = await request.get(file);
      expect(response.status(), file).toBe(200);
      expect(response.headers()['content-type'], file).not.toContain('text/html');
    }
    for (const probe of ['/.well-known/ard.json', '/.well-known/agent.json', '/agents.json']) {
      expect((await request.get(probe, { headers: { accept: 'text/html' } })).status(), probe).toBe(404);
    }
  });

  test('the app reports no violations: sign-up, dashboard, herd photo, PDF preview, Google, demo', async ({ page, baseURL }) => {
    await watchPolicy(page);
    await installMockBackend(page);
    // Later routes win: the cow, its photo, its PDF and Google's redirect back.
    await page.route(`${MOCK_API_ORIGIN}/api/animals/7`, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(COW) }));
    await page.route(`${MOCK_API_ORIGIN}/api/animals**`, (route) => (new URL(route.request().url()).pathname === '/api/animals'
      ? route.fulfill({ contentType: 'application/json', body: JSON.stringify([COW]) })
      : route.fallback()));
    await page.route(`${MOCK_API_ORIGIN}/api/v1/export/animal/7/pdf`, (route) => route.fulfill({ contentType: 'application/pdf', body: PDF }));
    await page.route('https://res.cloudinary.com/**', (route) => route.fulfill({ contentType: 'image/png', body: PNG }));
    await page.route(`${MOCK_API_ORIGIN}/api/auth/google/start**`, (route) => route.fulfill({
      status: 302,
      headers: { location: `${baseURL}/auth/google/complete?result=signup_required` },
    }));

    await test.step('register a farm', async () => {
      await page.goto('/register');
      await page.getByLabel('Full name').fill('Wanjiru Kamau');
      await page.getByLabel('Farm name').fill('CSP Farm');
      await page.getByLabel('Phone number').fill('0712345678');
      await page.getByLabel('Password', { exact: true }).fill('Maziwa1234a');
      await page.getByRole('button', { name: /Create farm account/ }).click();
      await expect(page).not.toHaveURL(/\/register/);
      await settle(page);
      await collect(page, 'app register and dashboard');
    });

    for (const route of ['/dashboard', '/operations/herd', '/operations/yield', '/finance/buyers', '/finance/ledger', '/operations/inventory', '/feeding', '/profile']) {
      await test.step(route, async () => {
        await page.goto(route);
        await settle(page);
        await collect(page, `app ${route}`);
      });
    }

    await test.step('a cow with a Cloudinary photo, and its PDF preview (blob: iframe)', async () => {
      const photo = page.waitForResponse(PHOTO_URL);
      await page.goto('/operations/animal/7');
      await photo;
      await settle(page);
      await page.getByRole('button', { name: 'Preview PDF' }).click();
      await expect(page.locator('iframe[src^="blob:"]')).toBeVisible();
      await page.waitForTimeout(500);
      await collect(page, 'app animal record');
    });

    await test.step('blob: images (attachment previews)', async () => {
      const loaded = await page.evaluate(async () => {
        const blob = await (await fetch('/brand/favicon-32.png')).blob();
        const img = new Image();
        img.src = URL.createObjectURL(blob);
        document.body.append(img);
        return new Promise((resolve) => { img.onload = () => resolve(true); img.onerror = () => resolve(false); });
      });
      expect(loaded).toBe(true);
      await collect(page, 'app blob image');
    });

    await test.step('Google sign-in: out to the API and back', async () => {
      await page.context().clearCookies();
      await page.evaluate(() => { sessionStorage.clear(); localStorage.clear(); });
      await page.goto('/login');
      const google = page.getByRole('link', { name: /Google/ });
      await expect(google).toHaveAttribute('href', new RegExp(`^${MOCK_API_ORIGIN}/api/auth/google/start`));
      await google.click();
      await expect(page).toHaveURL(/\/auth\/google\/complete\?result=signup_required/);
      await settle(page);
      await collect(page, 'app Google sign-in');
    });

    await test.step('demo and login pages', async () => {
      for (const route of ['/demo', '/login', '/forgot-password']) {
        await page.goto(route);
        await settle(page);
        await collect(page, `app ${route}`);
      }
    });

    expect(violations.filter((violation) => violation.step.startsWith('app'))).toEqual([]);
  });
});
