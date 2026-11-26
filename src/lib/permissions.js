import { hasRole } from './roles';

// Role rules for actions the backend's capability list (/me `capabilities`, lib/capabilities.js)
// doesn't cover yet. Each mirrors the backend route's role rule; the backend's answer stays the
// final word. BR-037 asks for capabilities so these can go.

// Data fixes on inventory items: `role_required(FARMER)` on the backend (app/api/inventory.py),
// which every farm admin role passes. Staff still see the warnings. The Inventory page also uses
// it for the stock count, which the backend allows farm hands too (POST /inventory/movements).
// TODO(BR-037): an explicit page grant also passes on the backend; a role check can't see it.
export function canFixInventoryItems(user) {
  return hasRole(user, ['FARMER', 'FARM_ADMIN', 'ADMIN']);
}
