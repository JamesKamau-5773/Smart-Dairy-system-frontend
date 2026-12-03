// The protected actions the signed-in user may take, as GET /api/auth/me reports them in
// `capabilities` (backend docs/contracts/capabilities.md, decided by the same registry the
// routes use). A button for one of these actions is shown by capability, never by role, so a
// button shown is a request the server accepts. The list is saved with the session, so it holds
// offline until /me can be read again.

/** Every action name in capabilities.md. */
export const CAPABILITY = Object.freeze({
  BREEDING_HEAT_OBSERVATION_CREATE: 'breeding.heat_observation.create',
  BREEDING_HEATS_DUE_VIEW: 'breeding.heats_due.view',
  FARM_SETTINGS_UPDATE: 'farm.settings.update',
  INVENTORY_ITEM_ARCHIVE: 'inventory.item.archive',
  INVENTORY_ITEM_DATA_FIX: 'inventory.item.data_fix',
  INVENTORY_ITEM_RESTORE: 'inventory.item.restore',
  INVENTORY_MOVEMENT_RECORD: 'inventory.movement.record',
  LEDGER_CORRECT: 'ledger.correct',
  LEDGER_RECEIPT_PHOTO_ADD: 'ledger.receipt_photo.add',
  MEMBER_DASHBOARD_VIEW: 'member_dashboard.view',
  MEMBERS_INVITE: 'members.invite',
  MILK_HOLD_RECORD: 'milk.hold.record',
  MILK_RELEASE: 'milk.release',
  MILK_TEST_RECORD: 'milk.test.record',
  NOTIFICATIONS_VIEW: 'notifications.view',
  PRODUCTION_YIELD_VERIFY: 'production.yield.verify',
  REPORTS_FINANCIAL: 'reports.financial',
  STAFF_ONBOARD: 'staff.onboard',
  STAFF_PASSWORD_RESET: 'staff.password_reset',
  SUBSCRIPTION_PAY: 'subscription.pay',
  TASKS_COMPLETE: 'tasks.complete',
  UNITS_LIST: 'units.list',
  UNITS_SAVE: 'units.save',
});

/**
 * True when the backend lists `action` for this user. A session that has no list yet (read
 * before /me answered) allows nothing; the list arrives with the next /me.
 */
export function can(user, action) {
  return Array.isArray(user?.capabilities) && user.capabilities.includes(action);
}
