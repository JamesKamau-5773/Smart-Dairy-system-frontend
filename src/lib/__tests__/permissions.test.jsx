import { describe, it, expect } from 'vitest';
import { canManageInventoryItems } from '../permissions';

describe('canManageInventoryItems matches role_required(FARMER) on archive, restore and data fixes', () => {
  it.each(['FARMER', 'FARM_ADMIN', 'ADMIN'])('allows %s', (role) => {
    expect(canManageInventoryItems({ role })).toBe(true);
  });

  it.each(['SUPER_ADMIN', 'FARM_MANAGER', 'FARM_HAND', 'PRIMARY_ADMIN', 'OWNER'])('does not allow %s', (role) => {
    expect(canManageInventoryItems({ role })).toBe(false);
  });

  it('does not allow a missing user', () => {
    expect(canManageInventoryItems(null)).toBe(false);
  });
});
