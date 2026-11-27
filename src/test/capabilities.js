// What GET /api/auth/me reports in `capabilities` and `page_access` for an account with its
// role's default page access (backend docs/contracts/capabilities.md, B7, B9 and BR-037). Test
// users carry these lists, as real sessions do, so pages and buttons appear by page access and
// capability, never by role.

/** Every page: a single-farm owner, a farm admin, a cooperative admin. */
export const OWNER_PAGE_ACCESS = Object.freeze(['breeding', 'customers', 'dashboard', 'feed', 'feeding', 'finance', 'herd', 'inventory', 'medical', 'member_admin', 'payroll', 'production', 'reports', 'safety', 'staff', 'tasks']);

/** A farm hand's default pages. */
export const FARM_HAND_PAGE_ACCESS = Object.freeze(['production', 'tasks', 'herd', 'feeding']);

/** A single-farm owner (FARMER, every page): every action. */
export const OWNER_CAPABILITIES = Object.freeze([
  'farm.settings.update',
  'inventory.item.archive',
  'inventory.item.data_fix',
  'inventory.item.restore',
  'inventory.movement.record',
  'ledger.correct',
  'ledger.receipt_photo.add',
  'member_dashboard.view',
  'members.invite',
  'milk.hold.record',
  'milk.release',
  'milk.test.record',
  'production.yield.verify',
  'staff.onboard',
  'staff.password_reset',
  'tasks.complete',
  'units.list',
  'units.save',
]);

/** A farm hand (production, tasks, herd, feeding): no finance or safety page by default. */
export const FARM_HAND_CAPABILITIES = Object.freeze(['member_dashboard.view', 'tasks.complete', 'units.list']);

/** A vet (herd, breeding, medical): releases milk since B9; no safety or feeding page by default. */
export const VET_CAPABILITIES = Object.freeze(['member_dashboard.view', 'milk.release']);

/** A cooperative admin (ADMIN, every page). */
export const COOP_ADMIN_CAPABILITIES = OWNER_CAPABILITIES;
