import { describe, expect, it } from 'vitest';
import { errorsCopy as en } from '../errors.en';
import { errorsCopy as sw } from '../errors.sw';

const enModules = import.meta.glob('../*.en.js', { eager: true, query: '?raw', import: 'default' });
const swModules = import.meta.glob('../*.sw.js', { eager: true, query: '?raw', import: 'default' });

describe('a Retry-After wait, relative in both languages', () => {
  it('counts seconds under a minute, then whole minutes rounded up', () => {
    expect(en.tryAgainIn(1)).toBe('Try again in 1 second');
    expect(en.tryAgainIn(42)).toBe('Try again in 42 seconds');
    expect(en.tryAgainIn(60)).toBe('Try again in 1 minute');
    expect(en.tryAgainIn(150)).toBe('Try again in 3 minutes');
    expect(sw.tryAgainIn(42)).toBe('Jaribu tena baada ya sekunde 42');
    expect(sw.tryAgainIn(180)).toBe('Jaribu tena baada ya dakika 3');
  });

  it('never words a wait as a clock time ("saa ${time}") anywhere', () => {
    const sources = [...Object.values(enModules), ...Object.values(swModules)];
    sources.forEach((source) => expect(source).not.toMatch(/saa \$\{time\}|try again at \$\{/i));
  });
});
