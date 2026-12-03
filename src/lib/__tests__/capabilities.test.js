import { describe, expect, it } from 'vitest';
import { can, CAPABILITY } from '../capabilities';

describe('can(user, action)', () => {
  it('follows the list /me sent, whatever the role', () => {
    const vet = { role: 'VETERINARY_DOCTOR', capabilities: ['milk.release'] };
    const manager = { role: 'FARM_MANAGER', capabilities: ['milk.hold.record'] };
    expect(can(vet, CAPABILITY.MILK_RELEASE)).toBe(true);
    expect(can(manager, CAPABILITY.MILK_RELEASE)).toBe(false);
    expect(can({ role: 'FARMER', capabilities: [] }, CAPABILITY.LEDGER_CORRECT)).toBe(false);
  });

  it('allows nothing before /me has sent a list', () => {
    expect(can({ role: 'FARMER' }, CAPABILITY.LEDGER_CORRECT)).toBe(false);
    expect(can(null, CAPABILITY.UNITS_LIST)).toBe(false);
  });

  it('names every action in the backend’s capabilities.md', () => {
    expect(Object.values(CAPABILITY).sort()).toEqual([
      'breeding.heat_observation.create', 'breeding.heats_due.view',
      'farm.settings.update', 'inventory.item.archive', 'inventory.item.data_fix', 'inventory.item.restore', 'inventory.movement.record',
      'ledger.correct', 'ledger.receipt_photo.add', 'member_dashboard.view', 'members.invite', 'milk.hold.record', 'milk.release', 'milk.test.record',
      'notifications.view', 'production.yield.verify', 'reports.financial',
      'staff.onboard', 'staff.password_reset', 'subscription.pay', 'tasks.complete', 'units.list', 'units.save',
    ]);
  });
});
