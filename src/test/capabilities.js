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
  'breeding.heat_observation.create',
  'breeding.heats_due.view',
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
  'notifications.view',
  'production.yield.verify',
  'reports.financial',
  'staff.onboard',
  'staff.password_reset',
  'subscription.pay',
  'tasks.complete',
  'units.list',
  'units.save',
]);

/** A farm hand (production, tasks, herd, feeding): no finance or safety page by default; heat alerts and heat records by their own gate. */
export const FARM_HAND_CAPABILITIES = Object.freeze(['breeding.heat_observation.create', 'breeding.heats_due.view', 'member_dashboard.view', 'tasks.complete', 'units.list']);

/** A vet (herd, breeding, medical): releases milk since B9; no safety or feeding page by default. */
export const VET_CAPABILITIES = Object.freeze(['breeding.heat_observation.create', 'breeding.heats_due.view', 'member_dashboard.view', 'milk.release']);

/** A cooperative admin (ADMIN, every page). */
export const COOP_ADMIN_CAPABILITIES = OWNER_CAPABILITIES;

// The session's page fields (backend BR-041, contract E2): every page key in the backend's order,
// what a page includes, and the pages a new login of each assignable role gets.
export const PAGE_KEYS = Object.freeze(['dashboard', 'production', 'tasks', 'herd', 'breeding', 'medical', 'feed', 'feeding', 'customers', 'finance', 'inventory', 'reports', 'safety', 'staff', 'payroll', 'member_admin']);
export const PAGE_IMPLIES = Object.freeze({ feed: ['feeding'] });
/** A FARM_ADMIN's role_page_defaults (contract E2). */
export const STAFF_ROLE_PAGE_DEFAULTS = Object.freeze({
  FARM_HAND: ['feeding', 'herd', 'production', 'tasks'],
  FARM_MANAGER: ['breeding', 'customers', 'dashboard', 'feed', 'herd', 'medical', 'production', 'reports', 'safety', 'tasks'],
  FARM_SUPERVISOR: ['breeding', 'feed', 'herd', 'medical', 'production', 'reports', 'safety', 'tasks'],
  VETERINARY_DOCTOR: ['breeding', 'herd', 'medical'],
});
/** A single-farm owner's: also FARMER and FARM_ADMIN, with every page. */
export const OWNER_ROLE_PAGE_DEFAULTS = Object.freeze({ ...STAFF_ROLE_PAGE_DEFAULTS, FARMER: [...PAGE_KEYS], FARM_ADMIN: [...PAGE_KEYS] });
/** The roles a FARM_ADMIN may give a staff login (`assignable_staff_roles`, backend B3), sorted. */
export const STAFF_ASSIGNABLE_STAFF_ROLES = Object.freeze(['FARM_HAND', 'FARM_MANAGER', 'FARM_SUPERVISOR', 'VETERINARY_DOCTOR']);
/** A single-farm owner's: FARM_ADMIN too. */
export const OWNER_ASSIGNABLE_STAFF_ROLES = Object.freeze(['FARM_ADMIN', ...STAFF_ASSIGNABLE_STAFF_ROLES]);
/** The page fields of an owner's session, to spread into a test user. */
export const OWNER_PAGE_FIELDS = Object.freeze({
  page_keys: PAGE_KEYS,
  page_implies: PAGE_IMPLIES,
  role_page_defaults: OWNER_ROLE_PAGE_DEFAULTS,
  assignable_staff_roles: OWNER_ASSIGNABLE_STAFF_ROLES,
});

