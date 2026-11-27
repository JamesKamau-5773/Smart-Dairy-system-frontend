import { afterEach, describe, expect, it } from 'vitest';
import { farmToday, setFarmTimeZone, setFarmToday } from '../localDate';
import { buildGroupTree, defaultOpenKeys } from '../groupTree';

afterEach(() => setFarmToday(null));

describe('farmToday (BR-035)', () => {
  it('is the backend’s farm day when the session carries one', () => {
    setFarmToday('2026-11-25');
    expect(farmToday()).toBe('2026-11-25');
  });

  it('is unknown until then: the device clock never decides it', () => {
    setFarmTimeZone('Africa/Nairobi');
    expect(farmToday()).toBeNull();
  });

  it('ignores anything that is not a YYYY-MM-DD date', () => {
    setFarmToday('25/11/2026');
    expect(farmToday()).toBeNull();
    setFarmToday(undefined);
    expect(farmToday()).toBeNull();
  });
});

describe('the groups opened at first without a farm day', () => {
  it('open the newest year and month instead of guessing today', () => {
    const records = [{ bucket: { year: '2026', month: '2026-11', day: '2026-11-25' } }, { bucket: { year: '2025', month: '2025-12', day: '2025-12-01' } }];
    const tree = buildGroupTree(records, (record) => record.bucket, null, ['year', 'month', 'day']);
    expect([...defaultOpenKeys(tree, null)].slice(0, 2)).toEqual([tree.roots[0].key, tree.roots[0].children[0].key]);
  });
});
