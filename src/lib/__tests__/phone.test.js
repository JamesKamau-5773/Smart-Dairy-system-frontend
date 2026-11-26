import { describe, expect, it } from 'vitest';
import { maskPhone, personNameText } from '../phone';

describe('personNameText', () => {
  it('shows a name as the backend sent it', () => {
    expect(personNameText('Wanjiru Kamau')).toBe('Wanjiru Kamau');
    expect(personNameText('  Kiprop Langat ')).toBe('Kiprop Langat');
  });

  it('masks a phone number sent as a name, in any of the forms numbers arrive in (BR-033)', () => {
    expect(personNameText('254722263584')).toBe('•••• 584');
    expect(personNameText('+254 722 263 584')).toBe('•••• 584');
    expect(personNameText('0722263584')).toBe('•••• 584');
  });

  it('keeps names that only contain digits among letters, and short numbers', () => {
    expect(personNameText('Farm hand 2')).toBe('Farm hand 2');
    expect(personNameText('1234')).toBe('1234');
  });

  it('gives the fallback when there is no name', () => {
    expect(personNameText(null)).toBe('—');
    expect(personNameText('   ')).toBe('—');
    expect(personNameText(undefined, '')).toBe('');
  });
});

describe('maskPhone', () => {
  it('keeps only the last 3 digits', () => {
    expect(maskPhone('+254 712 345 678')).toBe('•••• 678');
  });
});
