// A farm hand signs in and lands on the member dashboard (backend BR-037: the page follows
// member_dashboard.view, no longer the FARMER role; landing: dashboard page, else member
// dashboard, else the first page). Full stack only (E2E_FULL_STACK=1): it creates its own farm,
// a staff record and its login on the real backend, so it needs no seed.
import { expect, test } from '@playwright/test';

const FULL_STACK = process.env.E2E_FULL_STACK === '1';
const API = process.env.E2E_API_URL ?? 'http://localhost:5000/api';

test.skip(!FULL_STACK, 'Needs the real backend: staff logins are created there.');

// Unique Kenyan mobile numbers per run, so a shared database never collides.
const uniquePhone = (offset) => `07${String(Date.now() + offset).slice(-8)}`;

test('a farm hand signs in and lands on the member dashboard', async ({ page, browser }) => {
  const ownerPhone = uniquePhone(0);
  const handPhone = uniquePhone(1);
  const handPassword = `Mkamua${handPhone.slice(-4)}x`;

  await test.step('an owner registers a farm', async () => {
    await page.goto('/register');
    await page.getByLabel('Full name').fill('Wanjiru Kamau');
    await page.getByLabel('Farm name').fill(`E2E Farm ${ownerPhone.slice(-4)}`);
    await page.getByLabel('Phone number').fill(ownerPhone);
    await page.getByLabel('Password', { exact: true }).fill(`Maziwa${ownerPhone.slice(-4)}a`);
    await page.getByRole('button', { name: /Create farm account/ }).click();
    await expect(page).not.toHaveURL(/\/register/);
  });

  await test.step('the owner adds a farm hand with a login (the backend’s default pages)', async () => {
    const session = await page.evaluate(() => JSON.parse(sessionStorage.getItem('jivu_user')));
    const headers = { Authorization: `Bearer ${session.token}`, 'X-Tenant-ID': String(session.tenant_id), 'X-Farm-ID': String(session.farm_id) };
    const staff = await page.request.post(`${API}/hr/staff`, {
      headers,
      data: { full_name: 'Achieng Otieno', phone_number: `254${handPhone.slice(1)}`, role: 'FARM_HAND', base_salary: 15000, hire_date: '2026-11-01' },
    });
    expect(staff.ok(), await staff.text()).toBe(true);
    const employee = await staff.json();
    const provision = await page.request.post(`${API}/onboarding/provision`, {
      headers,
      data: { employee_id: employee.id ?? employee.data?.id, role: 'FARM_HAND', password: handPassword },
    });
    expect(provision.ok(), await provision.text()).toBe(true);
  });

  await test.step('the farm hand signs in on their own phone, sets a password, and lands on the member dashboard', async () => {
    // A phone of their own: nothing shared with the owner's session.
    const contextOptions = { ...test.info().project.use };
    delete contextOptions.defaultBrowserType;
    const handContext = await browser.newContext(contextOptions);
    const hand = await handContext.newPage();
    try {
      await hand.goto('/login');
      await hand.getByLabel('Phone or email').fill(handPhone);
      await hand.getByLabel('Password', { exact: true }).fill(handPassword);
      await hand.getByRole('button', { name: 'Log in' }).click();

      // A login set up by the owner must get a password of the farm hand's own first.
      await expect(hand).toHaveURL(/\/reset-required-password/);
      const newPassword = `ShambaLetu${handPhone.slice(-4)}z`; // 12+ characters
      await hand.locator('#new-password').fill(newPassword);
      await hand.locator('#confirm-password').fill(newPassword);
      await hand.locator('form button[type="submit"]').click();

      await expect(hand).toHaveURL(/\/member\/dashboard$/);
      await expect(hand.getByText('You don’t have access to this page')).toHaveCount(0);
    } finally {
      await handContext.close();
    }
  });
});
