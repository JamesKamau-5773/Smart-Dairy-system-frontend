// What GET /api/auth/me reports in `capabilities` for an account with its role's default page
// access (backend docs/contracts/capabilities.md, B7 and B9). Test users carry these lists, as
// real sessions do, so buttons appear by capability and never by role.

/** A single-farm owner (FARMER, every page): every action. */
export const OWNER_CAPABILITIES = Object.freeze([
  'inventory.item.archive',
  'inventory.item.restore',
  'ledger.correct',
  'ledger.receipt_photo.add',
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
export const FARM_HAND_CAPABILITIES = Object.freeze(['tasks.complete', 'units.list']);

/** A vet (herd, breeding, medical): releases milk since B9; no safety or feeding page by default. */
export const VET_CAPABILITIES = Object.freeze(['milk.release']);

/** A cooperative admin (ADMIN, every page). */
export const COOP_ADMIN_CAPABILITIES = OWNER_CAPABILITIES;
