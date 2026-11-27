import { describe, expect, it } from 'vitest';
import { milkerName, personName } from '../personName';

describe('personName (BR-033): the backend’s name, else the role in words, else "Team member"', () => {
  it('shows the name as the backend sent it', () => {
    expect(personName('  Wanjiru Kamau ', 'FARM_HAND')).toBe('Wanjiru Kamau');
  });

  it('words a missing name from the role, never showing the code', () => {
    expect(personName(null, 'FARM_HAND')).toBe('Farmhand');
    expect(personName('', 'VETERINARY_DOCTOR')).not.toContain('_');
  });

  it('says "Team member" when neither is known', () => {
    expect(personName(null)).toBe('Team member');
    expect(personName('   ', '')).toBe('Team member');
  });
});

describe('milkerName', () => {
  it('shows the milker, or "Not recorded" when no milker was recorded', () => {
    expect(milkerName('Kiprop Langat')).toBe('Kiprop Langat');
    expect(milkerName(null)).toBe('Not recorded');
  });
});
