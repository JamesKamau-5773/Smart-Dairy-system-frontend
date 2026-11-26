import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RoleRoute } from '../App';
import { useAuth } from '../contexts/AuthContext';
import { can, CAPABILITY } from '../lib/capabilities';
import { getDefaultLandingPath } from '../lib/roles';

void React;

vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }));
afterEach(cleanup);

// What GET /api/auth/me sends for each kind of account: the backend sends cooperative_id (= the tenant)
// for every account, and page_access from its role defaults.
const ALL_PAGES = ['breeding', 'customers', 'dashboard', 'feed', 'feeding', 'finance', 'herd', 'inventory', 'medical', 'member_admin', 'payroll', 'production', 'reports', 'safety', 'staff', 'tasks'];
const farmOwner = { id: 1, role: 'FARMER', tenant_type: 'single', tenant_id: 'tenant_1', cooperative_id: 'tenant_1', farm_id: 'farm_1', page_access: ALL_PAGES };
const farmAdmin = { id: 2, role: 'FARM_ADMIN', tenant_type: 'single', tenant_id: 'tenant_1', cooperative_id: 'tenant_1', farm_id: 'farm_1', page_access: ALL_PAGES };
const coopAdmin = { id: 3, role: 'ADMIN', tenant_type: 'cooperative', tenant_id: 'tenant_2', cooperative_id: 'tenant_2', farm_id: 'farm_2', page_access: ALL_PAGES };
const coopMember = { id: 4, role: 'FARMER', tenant_type: 'cooperative', tenant_id: 'tenant_2', cooperative_id: 'tenant_2', farm_id: 'farm_3', page_access: ALL_PAGES };
const farmHand = { id: 5, role: 'FARM_HAND', tenant_type: 'single', tenant_id: 'tenant_1', cooperative_id: 'tenant_1', farm_id: 'farm_1', page_access: ['production', 'tasks', 'herd', 'feeding'] };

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

const systemAdminGuard = (page) => <RoleRoute allowedRoles={['SUPER_ADMIN']}>{page}</RoleRoute>;

describe('RoleRoute runs the role check for every account', () => {
  it.each([
    ['a single-farm owner', farmOwner, '/dashboard'],
    ['a FARM_ADMIN', farmAdmin, '/dashboard'],
    ['a cooperative ADMIN', coopAdmin, '/cooperative-admin/members'],
  ])('keeps %s out of /system-admin/* and points them to their own landing page', (_label, user, landing) => {
    renderAt('/system-admin/dashboard', user, systemAdminGuard);
    expect(screen.queryByText('Protected page')).toBeNull();
    expect(screen.getByText('You don’t have access to this page')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Go to a page you can use' }).getAttribute('href')).toBe(landing);
    expect(getDefaultLandingPath(user)).toBe(landing);
  });

  it('leaves routes with a page key to the backend’s page_access', () => {
    const financeGuard = (page) => <RoleRoute allowedRoles={['ADMIN']}>{page}</RoleRoute>;
    renderAt('/finance/ledger', farmOwner, financeGuard);
    expect(screen.getByText('Protected page')).toBeTruthy();
  });

  it('keeps a buyer profile and the feed mixing planner open to owners and farm admins', () => {
    const guard = (page) => <RoleRoute allowedRoles={['ADMIN']}>{page}</RoleRoute>;
    for (const user of [farmOwner, farmAdmin]) {
      const { unmount } = renderAt('/finance/customers/12', user, guard);
      expect(screen.getByText('Protected page')).toBeTruthy();
      unmount();
      renderAt('/operations/feed-formulation', user, guard).unmount();
    }
  });
});

// Routes for an action in capabilities.md follow /me `capabilities`, never the role.
const withCaps = (user, capabilities) => ({ ...user, capabilities });

describe('unit helpers follow units.list from /me', () => {
  const guard = (page) => <RoleRoute allow={(user) => can(user, CAPABILITY.UNITS_LIST)}>{page}</RoleRoute>;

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
  const guard = (page) => <RoleRoute allow={(user) => can(user, CAPABILITY.MEMBERS_INVITE)}>{page}</RoleRoute>;

  it.each([['single-farm owner', farmOwner], ['farm admin', farmAdmin], ['cooperative admin', coopAdmin]])('lets the %s in when /me lists it', (_label, user) => {
    renderAt('/cooperative-admin/members', withCaps(user, ['members.invite']), guard);
    expect(screen.getByText('Protected page')).toBeTruthy();
  });

  it.each([['cooperative member farmer', coopMember], ['farm hand', farmHand]])('keeps a %s out when /me doesn’t list it', (_label, user) => {
    renderAt('/cooperative-admin/members', withCaps(user, ['units.list']), guard);
    expect(screen.queryByText('Protected page')).toBeNull();
  });
});
