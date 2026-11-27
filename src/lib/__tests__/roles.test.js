import { describe, expect, it } from 'vitest';
import { BACKEND_ROLES, hasPageAccess, normalizeRole } from '../roles';
import { getDefaultLandingPath } from '../landingPath';

describe('only the backend’s own role names count', () => {
  it('keeps every role the backend issues, unchanged', () => {
    for (const role of BACKEND_ROLES) expect(normalizeRole({ role })).toBe(role);
  });

  it.each([
    'SUPERADMIN', 'PRIMARY_ADMIN', 'OWNER', 'COOP_ADMIN', 'COOPERATIVE_ADMIN', 'MEMBER', 'MANAGER',
    'FARMHAND', 'HERDSMAN', 'VET_ASSISTANT', 'SUPERVISOR', 'CLERK', 'FINANCE', 'super_admin', 'admin',
  ])('treats %s as no role', (role) => {
    expect(normalizeRole({ role })).toBeNull();
  });

  it('gives a missing role no role instead of assuming FARMER', () => {
    expect(normalizeRole({})).toBeNull();
  });
});

describe('hasPageAccess: page_access is always a list (BR-037)', () => {
  it('follows the list, with `feed` including `feeding`', () => {
    expect(hasPageAccess({ page_access: ['dashboard'] }, 'dashboard')).toBe(true);
    expect(hasPageAccess({ page_access: ['herd'] }, 'dashboard')).toBe(false);
    expect(hasPageAccess({ page_access: ['feed'], page_implies: { feed: ['feeding'] } }, 'feeding')).toBe(true);
  });

  it('opens nothing for [] or a session without a list, whatever the role', () => {
    expect(hasPageAccess({ role: 'FARMER', tenant_type: 'single', page_access: [] }, 'dashboard')).toBe(false);
    expect(hasPageAccess({ role: 'FARMER', tenant_type: 'single' }, 'dashboard')).toBe(false);
  });
});

describe('getDefaultLandingPath: dashboard page, else member dashboard, else first page', () => {
  it('lands anyone with the dashboard page on the dashboard, a cooperative admin too', () => {
    expect(getDefaultLandingPath({ role: 'FARM_HAND', page_access: ['dashboard', 'tasks'] })).toBe('/dashboard');
    expect(getDefaultLandingPath({ role: 'ADMIN', tenant_type: 'cooperative', page_access: ['dashboard', 'member_admin'] })).toBe('/dashboard');
  });

  it('lands a member without the dashboard on the member dashboard when the backend allows it', () => {
    const user = { role: 'FARM_HAND', page_access: ['tasks'], capabilities: ['member_dashboard.view'] };
    expect(getDefaultLandingPath(user)).toBe('/member/dashboard');
  });

  it('lands on the first page the user has otherwise, never by role', () => {
    expect(getDefaultLandingPath({ role: 'FARMER', page_access: ['herd', 'tasks'], capabilities: [] })).toBe('/operations/routine');
  });

  it('lands someone with no pages on their own profile', () => {
    expect(getDefaultLandingPath({ role: 'CUSTOMER', page_access: [], capabilities: [] })).toBe('/profile');
  });
});
