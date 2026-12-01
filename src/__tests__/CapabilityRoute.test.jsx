import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CapabilityRoute } from '../App';
import { useAuth } from '../contexts/AuthContext';
import { can, CAPABILITY } from '../lib/capabilities';
import { canInviteCooperativeMembers } from '../lib/cooperativeAccess';
import { getDefaultLandingPath } from '../lib/landingPath';

void React;

vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }));
afterEach(cleanup);

// What GET /api/auth/me sends for each kind of account: cooperative_id only for a cooperative
// (backend B8), and page_access from its role defaults.
const ALL_PAGES = ['breeding', 'customers', 'dashboard', 'feed', 'feeding', 'finance', 'herd', 'inventory', 'medical', 'member_admin', 'payroll', 'production', 'reports', 'safety', 'staff', 'tasks'];
const farmOwner = { id: 1, role: 'FARMER', tenant_type: 'single', tenant_id: 'tenant_1', cooperative_id: null, farm_id: 'farm_1', page_access: ALL_PAGES };
const farmAdmin = { id: 2, role: 'FARM_ADMIN', tenant_type: 'single', tenant_id: 'tenant_1', cooperative_id: null, farm_id: 'farm_1', page_access: ALL_PAGES };
const coopAdmin = { id: 3, role: 'ADMIN', tenant_type: 'cooperative', tenant_id: 'tenant_2', cooperative_id: 'tenant_2', farm_id: 'farm_2', page_access: ALL_PAGES };
const coopMember = { id: 4, role: 'FARMER', tenant_type: 'cooperative', tenant_id: 'tenant_2', cooperative_id: 'tenant_2', farm_id: 'farm_3', page_access: ALL_PAGES };
const farmHand = { id: 5, role: 'FARM_HAND', tenant_type: 'single', tenant_id: 'tenant_1', cooperative_id: null, farm_id: 'farm_1', page_access: ['production', 'tasks', 'herd', 'feeding'] };

function renderAt(path, user, guard) {
  useAuth.mockReturnValue({ currentUser: user, isLoading: false });
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="*" element={guard(<div>Protected page</div>)} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('the member dashboard follows member_dashboard.view (BR-037), not the FARMER role', () => {
  const guard = (page) => <CapabilityRoute allow={(user) => can(user, CAPABILITY.MEMBER_DASHBOARD_VIEW)}>{page}</CapabilityRoute>;

  it.each([['farm hand', farmHand], ['cooperative member farmer', coopMember]])('lets a %s in when /me lists it', (_label, user) => {
    renderAt('/member/dashboard', { ...user, capabilities: ['member_dashboard.view'] }, guard);
    expect(screen.getByText('Protected page')).toBeTruthy();
  });

  it('keeps a FARMER out when /me doesn’t list it, and points to a page they have', () => {
    const user = { ...farmOwner, page_access: ['herd'], capabilities: [] };
    renderAt('/member/dashboard', user, guard);
    expect(screen.queryByText('Protected page')).toBeNull();
    expect(screen.getByRole('link', { name: 'Go to a page you can use' }).getAttribute('href')).toBe(getDefaultLandingPath(user));
  });
});

// Routes for an action in capabilities.md follow /me `capabilities`, never the role.
const withCaps = (user, capabilities) => ({ ...user, capabilities });

describe('unit helpers follow units.list from /me', () => {
  const guard = (page) => <CapabilityRoute allow={(user) => can(user, CAPABILITY.UNITS_LIST)}>{page}</CapabilityRoute>;

  it.each([
    ['owner', withCaps(farmOwner, ['units.list', 'units.save'])],
    ['farm hand with the feeding page', withCaps(farmHand, ['units.list'])],
  ])('lets the %s in', (_label, user) => {
    renderAt('/operations/unit-conversions', user, guard);
    expect(screen.getByText('Protected page')).toBeTruthy();
  });

  it.each([
    ['farm admin the backend didn’t list it for', withCaps(farmAdmin, [])],
    ['session read before /me answered', farmOwner],
  ])('keeps a %s out', (_label, user) => {
    renderAt('/operations/unit-conversions', user, guard);
    expect(screen.queryByText('Protected page')).toBeNull();
  });
});

describe('member onboarding follows members.invite from /me', () => {
  const guard = (page) => <CapabilityRoute allow={canInviteCooperativeMembers}>{page}</CapabilityRoute>;

  it('lets a cooperative admin in when /me lists members.invite', () => {
    const user = coopAdmin;
    renderAt('/cooperative-admin/members', withCaps(user, ['members.invite']), guard);
    expect(screen.getByText('Protected page')).toBeTruthy();
  });

  it.each([
    ['single-farm owner', farmOwner],
    ['farm admin', farmAdmin],
    ['cooperative member farmer', coopMember],
    ['farm hand', farmHand],
  ])('keeps a %s out', (_label, user) => {
    renderAt('/cooperative-admin/members', withCaps(user, ['members.invite']), guard);
    expect(screen.queryByText('Protected page')).toBeNull();
  });
});

describe('farm settings follow farm.settings.update from /me', () => {
  const guard = (page) => <CapabilityRoute allow={(user) => can(user, CAPABILITY.FARM_SETTINGS_UPDATE)}>{page}</CapabilityRoute>;

  it('lets the owner in when /me lists it, and keeps a FARMER out when it doesn’t (a cooperative member)', () => {
    renderAt('/settings/farm', withCaps(farmOwner, ['farm.settings.update']), guard);
    expect(screen.getByText('Protected page')).toBeTruthy();
    cleanup();
    renderAt('/settings/farm', withCaps(coopMember, []), guard);
    expect(screen.queryByText('Protected page')).toBeNull();
  });
});
