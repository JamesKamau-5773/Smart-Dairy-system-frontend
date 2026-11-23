import { hasRole as hasAnyRole } from './roles';

// Lightweight permission helpers to keep UI components SRP-compliant. Each mirrors the backend
// rule for its action; the backend's answer stays the final word.

export function hasRole(user, targetRole) {
  if (!targetRole) return false;
  return hasAnyRole(user, [targetRole]);
}

// Archive, restore and data fixes on inventory items: `role_required(FARMER)` on the backend
// (app/api/inventory.py), which every farm admin role passes. Staff still see the warnings.
export function canManageInventoryItems(user) {
  return hasAnyRole(user, ['FARMER', 'FARM_ADMIN', 'ADMIN']);
}

export default { hasRole, canManageInventoryItems };
