import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CapabilityRoute } from '../App';
import { useAuth } from '../contexts/AuthContext';
import Sidebar from '../layouts/Sidebar';
import { canInviteCooperativeMembers } from '../lib/cooperativeAccess';
import { shellCopy } from '../i18n/shell';
import { COOP_ADMIN_CAPABILITIES, OWNER_CAPABILITIES, OWNER_PAGE_ACCESS } from '../test/capabilities';

void React;

vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }));
// FarmSwitcher loads farms from the backend; it is not under test here.
vi.mock('../layouts/FarmSwitcher', () => ({ default: () => null }));
afterEach(cleanup);

const desktopWidth = (query) => ({ matches: query === '(min-width: 768px)', addEventListener() {}, removeEventListener() {} });
beforeAll(() => { window.matchMedia = desktopWidth; });
afterAll(() => { delete window.matchMedia; });

// Accounts as GET /api/auth/me sends them (backend docs/contracts/capabilities.md: members.invite
// is exactly ADMIN, FARMER, FARM_ADMIN on the member_admin page, "a FARMER only on a single-farm
// workspace"; FARMER and ADMIN have every page by default).
const cooperative = { tenant_type: 'cooperative', tenant_id: 'tenant_2', cooperative_id: 'tenant_2' };
const withoutPage = OWNER_PAGE_ACCESS.filter((key) => key !== 'member_admin');
const withoutInvite = OWNER_CAPABILITIES.filter((name) => name !== 'members.invite');

const coopAdmin = { id: 3, role: 'ADMIN', ...cooperative, farm_id: 'farm_2', page_access: OWNER_PAGE_ACCESS, capabilities: COOP_ADMIN_CAPABILITIES };
const CASES = [
  ['a cooperative admin with members.invite and the member_admin page', coopAdmin, true],
  ['a cooperative member farmer, as the backend sends it (no members.invite)', { id: 4, role: 'FARMER', ...cooperative, farm_id: 'farm_3', page_access: OWNER_PAGE_ACCESS, capabilities: withoutInvite }, false],
  ['members.invite without the member_admin page', { ...coopAdmin, page_access: withoutPage }, false],
  ['the member_admin page without members.invite', { ...coopAdmin, capabilities: withoutInvite }, false],
  ['a single-farm owner (not a cooperative)', { id: 1, role: 'FARMER', tenant_type: 'single', tenant_id: 'tenant_1', cooperative_id: null, farm_id: 'farm_1', page_access: OWNER_PAGE_ACCESS, capabilities: OWNER_CAPABILITIES }, false],
];

function routeLetsIn(user) {
  useAuth.mockReturnValue({ currentUser: user, isLoading: false });
  render(
    <MemoryRouter initialEntries={['/cooperative-admin/members']}>
      <Routes>
        <Route path="*" element={<CapabilityRoute allow={canInviteCooperativeMembers}><div>Protected page</div></CapabilityRoute>} />
      </Routes>
    </MemoryRouter>,
  );
  const shown = screen.queryByText('Protected page') !== null;
  cleanup();
  return shown;
}

function sidebarLinks(user) {
  useAuth.mockReturnValue({ currentUser: user, sessionConfirmed: true });
  render(<MemoryRouter><Sidebar /></MemoryRouter>);
  // Sections start folded; unfold them so a missing link isn't just a closed section.
  screen.queryAllByRole('button', { name: /^Toggle .* section$/ }).forEach((button) => fireEvent.click(button));
  const shown = screen.queryAllByRole('link', { name: shellCopy.nav.items.memberOnboarding }).length > 0;
  cleanup();
  return shown;
}

describe('member onboarding: one rule for the route and the sidebar link', () => {
  it.each(CASES)('%s', (_label, user, allowed) => {
    expect(canInviteCooperativeMembers(user)).toBe(allowed);
    expect(routeLetsIn(user)).toBe(allowed);
    expect(sidebarLinks(user)).toBe(allowed);
  });
});
