import { describe, expect, it } from 'vitest';
import { BACKEND_ROLES, canAccessCommandCenter, getDefaultLandingPath, getRoleSet, hasRole, isCooperativeAdmin, isSuperAdmin, normalizeRole } from '../roles';

describe('only the backend’s own role names count', () => {
  it('keeps every role the backend issues, unchanged', () => {
    for (const role of BACKEND_ROLES) expect(normalizeRole({ role })).toBe(role);
  });

  it.each([
    'SUPERADMIN', 'PRIMARY_ADMIN', 'OWNER', 'COOP_ADMIN', 'COOPERATIVE_ADMIN', 'MEMBER', 'MANAGER',
    'FARMHAND', 'HERDSMAN', 'VET_ASSISTANT', 'SUPERVISOR', 'CLERK', 'FINANCE', 'super_admin', 'admin',
  ])('treats %s as no role', (role) => {
    expect(normalizeRole({ role })).toBeNull();
    expect(getRoleSet({ role })).toEqual([]);
    expect(isSuperAdmin({ role })).toBe(false);
    expect(isCooperativeAdmin({ role })).toBe(false);
  });

  it('gives a missing role no access instead of assuming FARMER', () => {
    expect(normalizeRole({})).toBeNull();
    expect(hasRole({}, ['FARMER'])).toBe(false);
  });

  it('reads only `role`, never role fields an older frontend derived', () => {
    const saved = { role: 'FARM_HAND', role_set: ['ADMIN'], organization_role: 'ADMIN', roles: ['SUPER_ADMIN'] };
    expect(getRoleSet(saved)).toEqual(['FARM_HAND']);
    expect(hasRole(saved, ['ADMIN'])).toBe(false);
  });
});

describe('role inheritance matches the backend (decorators.py ROLE_INHERITANCE)', () => {
  it('lets a manager act as a supervisor and a farm hand, and a supervisor as a farm hand', () => {
    expect(getRoleSet({ role: 'FARM_MANAGER' })).toEqual(['FARM_MANAGER', 'FARM_SUPERVISOR', 'FARM_HAND']);
    expect(getRoleSet({ role: 'FARM_SUPERVISOR' })).toEqual(['FARM_SUPERVISOR', 'FARM_HAND']);
    expect(getRoleSet({ role: 'FARM_HAND' })).toEqual(['FARM_HAND']);
  });

  it('never lets a lower role act as a higher one', () => {
    expect(hasRole({ role: 'FARM_HAND' }, ['FARM_MANAGER', 'FARM_SUPERVISOR'])).toBe(false);
  });
});

describe('canAccessCommandCenter', () => {
  it('follows the backend’s page_access when the session has it', () => {
    expect(canAccessCommandCenter({ role: 'FARM_HAND', page_access: ['dashboard'] })).toBe(true);
    expect(canAccessCommandCenter({ role: 'ADMIN', page_access: ['herd'] })).toBe(false);
  });

  it('falls back to the roles whose backend default includes the dashboard', () => {
    expect(canAccessCommandCenter({ role: 'FARMER', tenant_type: 'single' })).toBe(true);
    expect(canAccessCommandCenter({ role: 'ADMIN', tenant_type: 'cooperative', cooperative_id: 't' })).toBe(true);
    expect(canAccessCommandCenter({ role: 'FARM_ADMIN', tenant_type: 'cooperative', cooperative_id: 't' })).toBe(true);
    expect(canAccessCommandCenter({ role: 'FARM_MANAGER', tenant_type: 'cooperative', cooperative_id: 't' })).toBe(true);
    expect(canAccessCommandCenter({ role: 'FARM_HAND', tenant_type: 'cooperative', cooperative_id: 't' })).toBe(false);
  });

  it('never opens farm pages to the platform admin', () => {
    expect(canAccessCommandCenter({ role: 'SUPER_ADMIN', tenant_type: 'cooperative', cooperative_id: 't', page_access: [] })).toBe(false);
  });
});

describe('getDefaultLandingPath', () => {
  it('sends farm staff without the dashboard to the member dashboard', () => {
    const user = { role: 'FARM_HAND', tenant_type: 'cooperative', cooperative_id: 't', page_access: ['tasks'] };
    expect(getDefaultLandingPath(user)).toBe('/member/dashboard');
  });

  it('sends a cooperative admin to member onboarding', () => {
    expect(getDefaultLandingPath({ role: 'ADMIN', tenant_type: 'cooperative', cooperative_id: 't' })).toBe('/cooperative-admin/members');
  });
});
