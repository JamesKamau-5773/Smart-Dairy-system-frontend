import { describe, expect, it } from 'vitest';
import { farmCalendarDate, setFarmTimeZone } from '../localDate';

describe('farmCalendarDate', () => {
  it('gives the farm day a backend instant falls on, in the farm’s timezone', () => {
    setFarmTimeZone('Africa/Nairobi');
    // 23:59:59 on 1 March in Nairobi (the end of a subscription period), and 00:00 on 5 March.
    expect(farmCalendarDate('2027-03-01T20:59:59Z')).toBe('2027-03-01');
    expect(farmCalendarDate('2027-03-04T21:00:00Z')).toBe('2027-03-05');
  });

  it('is null for nothing or an unreadable value', () => {
    expect(farmCalendarDate(null)).toBeNull();
    expect(farmCalendarDate('')).toBeNull();
    expect(farmCalendarDate('not a date')).toBeNull();
  });
});
