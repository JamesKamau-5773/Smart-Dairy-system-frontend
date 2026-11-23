import { canViewAdminControls, hasPageAccess } from './roles';

// Which menu links a user sees, shared by the sidebar and the phone bottom bar so the two never
// disagree. Hiding a link is a convenience only: the backend decides what each user may do.

/**
 * Roles the unit helpers page lets in (its route and its menu link both use this). Matches the
 * backend's `POST /api/units/conversions` (`role_required(FARMER)`, which every farm admin role
 * passes); that path has no page key, so page access doesn't change it.
 */
export const UNIT_HELPER_ROLES = Object.freeze(['FARMER', 'FARM_ADMIN', 'ADMIN']);

/**
 * Member onboarding (invite or import members). Matches the backend's `_member_manager`
 * (app/api/tenant.py): a cooperative ADMIN, a FARM_ADMIN, or the owner of a single-farm tenant.
 */
export const canManageMembers = (user) => {
  const role = String(user?.role ?? '').toUpperCase();
  if (role === 'ADMIN' || role === 'FARM_ADMIN') return true;
  return role === 'FARMER' && user?.tenant_type === 'single';
};

/** Production Log: the farm's plan and the user's page access include milk records. */
export const canSeeProductionLog = (user) => hasPageAccess(user, 'production');

/** Buyers list: managers and admins with access to the customers area. */
export const canSeeBuyers = (user) => canViewAdminControls(user) && hasPageAccess(user, 'customers');

/** Ledger: managers and admins with access to the finance area. */
export const canSeeLedger = (user) => canViewAdminControls(user) && hasPageAccess(user, 'finance');
