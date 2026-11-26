import { isPlatformAdmin, PLATFORM_ROUTES, PLATFORM_STEPS } from './platformSession';

// The signed-in user's role, exactly as the backend reports it on the session (`role` from
// GET /api/auth/me and the login response; app/models/user.py `Role`). No other names count:
// a value the backend doesn't issue is no role at all.
//
// Hiding a link or a button by role is a convenience only; the backend decides every action.

/** Every role the backend issues. */
export const BACKEND_ROLES = Object.freeze([
  'SUPER_ADMIN',
  'ADMIN',
  'FARMER',
  'FARM_ADMIN',
  'FARM_MANAGER',
  'FARM_SUPERVISOR',
  'FARM_HAND',
  'VETERINARY_DOCTOR',
  'CUSTOMER',
]);

// The backend's role inheritance (app/utils/decorators.py ROLE_INHERITANCE): a manager may do
// what a supervisor and a farm hand may do, and a supervisor what a farm hand may do.
const ROLE_INHERITANCE = Object.freeze({
  FARM_MANAGER: ['FARM_SUPERVISOR', 'FARM_HAND'],
  FARM_SUPERVISOR: ['FARM_HAND'],
});

/** The backend role on the session, or null when it is missing or not a backend role. */
export const normalizeRole = (user) => {
  const role = user?.role;
  return typeof role === 'string' && BACKEND_ROLES.includes(role) ? role : null;
};

/** The role plus the roles it inherits on the backend. */
export const getRoleSet = (user) => {
  const role = normalizeRole(user);
  return role ? [role, ...(ROLE_INHERITANCE[role] ?? [])] : [];
};

/** True when the user's role (or one it inherits) is one of `allowedRoles`. */
export const hasRole = (user, allowedRoles = []) => {
  const roleSet = getRoleSet(user);
  return allowedRoles.some((role) => roleSet.includes(role));
};

export const isSingleTenantUser = (user) => {
  if (!user) return false;

  const tenantType = String(user.tenant_type || user.tenantType || '').toLowerCase();
  if (tenantType === 'single') return true;

  // Backward-compatibility for older sessions that have tenant scope but no cooperative scope.
  return Boolean(user.tenant_id || user.tenantId) && !(user.cooperative_id || user.cooperativeId);
};

export const isSuperAdmin = (user) => normalizeRole(user) === 'SUPER_ADMIN';
export const isCooperativeAdmin = (user) => normalizeRole(user) === 'ADMIN';
export const isFarmAdmin = (user) => normalizeRole(user) === 'FARM_ADMIN';
export const isFarmer = (user) => normalizeRole(user) === 'FARMER';

// A broader page key that also grants narrower ones (backend page access rules).
// `feed` (planning, costs, recipes) includes `feeding` (daily feeding only).
const PAGE_ACCESS_INCLUDES = Object.freeze({
  feed: ['feeding'],
});

export const hasPageAccess = (user, pageKey) => {
  if (!Array.isArray(user?.page_access)) return true;
  return user.page_access.some((granted) => granted === pageKey || PAGE_ACCESS_INCLUDES[granted]?.includes(pageKey));
};

// Command Center: the backend's page_access decides (`dashboard`). Sessions saved before
// page_access existed fall back to the roles whose backend default includes the dashboard.
// TODO(BR-037): drop the role fallbacks here once every session is known to carry page_access.
export const canAccessCommandCenter = (user) => {
  if (Array.isArray(user?.page_access)) return hasPageAccess(user, 'dashboard');
  if (isSingleTenantUser(user)) return true;
  if (isCooperativeAdmin(user) || isFarmAdmin(user)) return true;
  return hasRole(user, ['FARM_MANAGER']);
};

export const canViewAdminControls = (user) => {
  if (Array.isArray(user?.page_access)) return user.page_access.length > 0;
  return isSingleTenantUser(user) || isCooperativeAdmin(user) || isFarmAdmin(user);
};

export const getDefaultLandingPath = (user) => {
  // The platform tenant is a 'single' tenant with no farm: the platform admin never lands on farm pages.
  if (isPlatformAdmin(user)) return PLATFORM_ROUTES[PLATFORM_STEPS.READY];
  if (isSingleTenantUser(user)) return '/dashboard';
  if (isCooperativeAdmin(user)) return '/cooperative-admin/members';
  if (canAccessCommandCenter(user)) return '/dashboard';
  if (isFarmer(user) || hasRole(user, ['FARM_SUPERVISOR', 'FARM_HAND', 'VETERINARY_DOCTOR'])) {
    return '/member/dashboard';
  }
  return '/dashboard';
};
