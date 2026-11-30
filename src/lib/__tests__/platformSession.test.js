import { describe, expect, it } from 'vitest';
import { platformRoute, platformStep } from '../platformSession';
import { getGateRoute } from '../authState';
import { getDefaultLandingPath } from '../landingPath';
import { OWNER_PAGE_ACCESS } from '../../test/capabilities';

// The platform tenant is a 'single' tenant with no farm (backend app/services/platform_tenant.py).
const admin = (fields) => ({ role: 'SUPER_ADMIN', tenant_type: 'single', tenant_id: 'tenant_1', cooperative_id: 'tenant_1', farm_id: null, page_access: [], is_platform_admin: true, ...fields });
const farmer = { role: 'FARMER', tenant_type: 'single', tenant_id: 'tenant_2', cooperative_id: 'tenant_2', farm_id: 'farm_2', page_access: [...OWNER_PAGE_ACCESS], is_platform_admin: false, mfa_enrolled: false, mfa_verified: false };

describe('platform admin routing comes only from /me', () => {
  it.each([
    [{ mfa_enrolled: false, mfa_verified: false }, 'enrol', '/platform/two-factor/setup'],
    [{ mfa_enrolled: true, mfa_verified: false }, 'verify', '/platform/two-factor'],
    [{ mfa_enrolled: true, mfa_verified: true }, 'ready', '/platform'],
  ])('%o → %s', (fields, step, route) => {
    expect(platformStep(admin(fields))).toBe(step);
    expect(platformRoute(admin(fields))).toBe(route);
  });

  it('puts the two-factor step before every other gate, including a required password change', () => {
    const user = admin({ mfa_enrolled: true, mfa_verified: false, requires_password_reset: true });
    expect(getGateRoute(user)).toBe('/platform/two-factor');
    expect(getGateRoute({ ...user, mfa_verified: true })).toBe('/reset-required-password');
  });

  it('lands the verified platform admin on the platform page, never the farm dashboard', () => {
    expect(getDefaultLandingPath(admin({ mfa_enrolled: true, mfa_verified: true }))).toBe('/platform');
  });

  it('ignores the role alone: a SUPER_ADMIN role without is_platform_admin gets no platform screens', () => {
    const stale = { role: 'SUPER_ADMIN', tenant_type: 'single', tenant_id: 't', cooperative_id: 't' };
    expect(platformStep(stale)).toBeNull();
    expect(getGateRoute(stale)).toBeNull();
  });

  it('leaves farm users exactly as before', () => {
    expect(platformStep(farmer)).toBeNull();
    expect(getGateRoute(farmer)).toBeNull();
    expect(getDefaultLandingPath(farmer)).toBe('/dashboard');
  });
});
