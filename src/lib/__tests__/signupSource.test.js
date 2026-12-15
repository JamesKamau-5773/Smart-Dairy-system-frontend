import { describe, expect, it } from 'vitest';
import { captureSignupSource, describeVisit, readSignupSource, withSignupSource } from '../signupSource';

const memoryStorage = () => {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) };
};
const DAY = 24 * 60 * 60 * 1000;

describe('describeVisit', () => {
  it('keeps the campaign tags, the linking site and the landing page', () => {
    expect(describeVisit('https://www.maziwasmart.co.ke/features/milk-records?utm_source=whatsapp&utm_medium=group&utm_campaign=nakuru&fbclid=x', 'https://l.facebook.com/x?y=1')).toEqual({
      utm_source: 'whatsapp', utm_medium: 'group', utm_campaign: 'nakuru', referrer_host: 'l.facebook.com', landing_path: '/features/milk-records',
    });
  });

  it('leaves out a referrer from the site itself and empty tags', () => {
    expect(describeVisit('https://www.maziwasmart.co.ke/?utm_source=', 'https://www.maziwasmart.co.ke/sw')).toEqual({ landing_path: '/' });
  });

  it('cuts every value to 200 characters', () => {
    expect(describeVisit(`https://www.maziwasmart.co.ke/?utm_campaign=${'a'.repeat(300)}`).utm_campaign).toHaveLength(200);
  });
});

describe('first touch', () => {
  it('keeps the first visit and ignores later ones for 90 days', () => {
    const storage = memoryStorage();
    captureSignupSource({ href: 'https://www.maziwasmart.co.ke/?utm_source=youtube', referrer: '', storage, now: 0 });
    captureSignupSource({ href: 'https://www.maziwasmart.co.ke/register', referrer: 'https://www.google.com/', storage, now: 10 * DAY });
    expect(readSignupSource({ storage, now: 10 * DAY })).toEqual({ utm_source: 'youtube', landing_path: '/' });
  });

  it('replaces a source older than 90 days', () => {
    const storage = memoryStorage();
    captureSignupSource({ href: 'https://www.maziwasmart.co.ke/?utm_source=youtube', storage, now: 0 });
    expect(readSignupSource({ storage, now: 91 * DAY })).toBeUndefined();
    captureSignupSource({ href: 'https://www.maziwasmart.co.ke/register', referrer: 'https://www.google.com/', storage, now: 91 * DAY });
    expect(readSignupSource({ storage, now: 91 * DAY })).toEqual({ referrer_host: 'www.google.com', landing_path: '/register' });
  });

  it('survives blocked or broken storage', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(() => captureSignupSource({ href: 'https://www.maziwasmart.co.ke/', storage: blocked })).not.toThrow();
    expect(readSignupSource({ storage: { getItem: () => '{not json' } })).toBeUndefined();
  });
});

describe('withSignupSource', () => {
  it('adds the saved source to a registration, and nothing when there is none', () => {
    const storage = memoryStorage();
    expect(withSignupSource({ farm_name: 'Silato' }, { storage })).toEqual({ farm_name: 'Silato' });
    captureSignupSource({ href: 'https://www.maziwasmart.co.ke/?utm_source=radio', storage, now: 0 });
    expect(withSignupSource({ farm_name: 'Silato' }, { storage, now: 1 })).toEqual({ farm_name: 'Silato', signup_source: { utm_source: 'radio', landing_path: '/' } });
  });
});
