import { afterEach, describe, expect, it, vi } from 'vitest';
import { SIGN_UP, signUpPhrases } from '../signUp';
import { PRICING, SUBSCRIPTIONS_LIVE } from '../../site/config';

describe('signUpPhrases: one switch for the site and the app (SUBSCRIPTIONS_LIVE)', () => {
  it('is neutral while subscriptions are not live, with no free or trial wording', () => {
    const { en, sw } = signUpPhrases(false);
    expect(en).toEqual({ label: 'Create your farm', inSentence: 'create your farm' });
    expect(sw.label).toBe('Fungua shamba lako');
    expect(`${en.label} ${sw.label}`).not.toMatch(/free|trial|bure/i);
  });

  it('offers the trial, with the site’s day count, once they are live', () => {
    const { en, sw } = signUpPhrases(true);
    expect(PRICING.trialDays).toBe(30);
    expect(en).toEqual({ label: 'Start your 30-day free trial', inSentence: 'start your 30-day free trial' });
    expect(sw.label).toBe('Anza majaribio ya bure ya siku 30');
  });

  it('follows the config today', () => {
    expect(SIGN_UP).toEqual(signUpPhrases(SUBSCRIPTIONS_LIVE));
  });
});

describe('the app’s sign-up wording once SUBSCRIPTIONS_LIVE is true', () => {
  afterEach(() => {
    vi.doUnmock('../../site/config.js');
    vi.resetModules();
  });

  it('offers the free trial in the demo banner, the demo notices and the demo errors', async () => {
    vi.resetModules();
    vi.doMock('../../site/config.js', async (importOriginal) => ({ ...(await importOriginal()), SUBSCRIPTIONS_LIVE: true }));
    const { shellCopy } = await import('../shell.en.js');
    const { authCopy } = await import('../auth.en.js');
    const { errorsCopy } = await import('../errors.en.js');
    const { accountCopy } = await import('../account.en.js');
    expect(shellCopy.demo.createFarm).toBe('Start your 30-day free trial');
    expect(shellCopy.demo.endingSoon(5)).toBe('Your demo ends in 5 minutes. Start your 30-day free trial to keep your own records.');
    expect(shellCopy.demo.expiredMessage).toContain('or start your 30-day free trial to keep your records.');
    expect(authCopy.demo.createFarm).toBe('Start your 30-day free trial');
    expect(JSON.stringify(errorsCopy)).toContain('This is a demo. Start your 30-day free trial to save your own records.');
    expect(accountCopy.demoNotice).toBe('This is the demo. Start your 30-day free trial to change a profile or a password.');
  });
});
