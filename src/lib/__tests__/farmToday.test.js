import { afterEach, describe, expect, it } from 'vitest';
import { farmToday, setFarmTimeZone, setFarmToday, todayLocalIso } from '../localDate';

afterEach(() => setFarmToday(null));

describe('farmToday', () => {
  it('is the backend’s farm day when the session carries one (BR-035)', () => {
    setFarmToday('2026-11-25');
    expect(farmToday()).toBe('2026-11-25');
  });

  it('falls back to the device clock in the backend’s timezone until then', () => {
    setFarmTimeZone('Africa/Nairobi');
    expect(farmToday()).toBe(todayLocalIso());
  });

  it('ignores anything that is not a YYYY-MM-DD date', () => {
    setFarmToday('25/11/2026');
    expect(farmToday()).toBe(todayLocalIso());
    setFarmToday(undefined);
    expect(farmToday()).toBe(todayLocalIso());
  });
});
