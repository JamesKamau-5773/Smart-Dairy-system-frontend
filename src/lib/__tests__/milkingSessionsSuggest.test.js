import { describe, expect, it } from 'vitest';
import { sessionForHour } from '../milkingSessions';

describe('sessionForHour', () => {
  it('suggests by the farm clock: morning before 11, midday to 15:59, evening from 16', () => {
    expect(sessionForHour([], 6)).toBe('Morning');
    expect(sessionForHour([], 10)).toBe('Morning');
    expect(sessionForHour([], 11)).toBe('Midday');
    expect(sessionForHour([], 15)).toBe('Midday');
    expect(sessionForHour([], 16)).toBe('Evening');
    expect(sessionForHour([], 20)).toBe('Evening');
  });

  it('stays within the sessions the farm milks', () => {
    expect(sessionForHour(['Morning', 'Evening'], 13)).toBe('Morning');
    expect(sessionForHour(['Morning', 'Evening'], 20)).toBe('Evening');
    expect(sessionForHour(['Evening'], 7)).toBe('Evening');
  });
});
