import { describe, it, expect } from 'vitest';
import { canFixInventoryItems } from '../permissions';

describe('canFixInventoryItems matches role_required(FARMER) on stock counts and data fixes', () => {
  it.each(['FARMER', 'FARM_ADMIN', 'ADMIN'])('allows %s', (role) => {
    expect(canFixInventoryItems({ role })).toBe(true);
  });

  it.each(['SUPER_ADMIN', 'FARM_MANAGER', 'FARM_HAND', 'PRIMARY_ADMIN', 'OWNER'])('does not allow %s', (role) => {
    expect(canFixInventoryItems({ role })).toBe(false);
  });

  it('does not allow a missing user', () => {
    expect(canFixInventoryItems(null)).toBe(false);
  });
});
