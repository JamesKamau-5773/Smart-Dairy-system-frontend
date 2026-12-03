import { describe, expect, it } from 'vitest';
import {
  canPayForFarm, forFarmOwner, getSubscriptionState, isFarmOwner, isFarmWritable, notStartedPrompt, subscriptionNotice,
  SUBSCRIPTION_REFUSALS, TRIAL_PROMINENT_DAYS,
} from '../subscription';

const withStatus = (status) => ({ id: 1, subscription: { status, tier: 'SMALL', days_left: null } });

describe('getSubscriptionState', () => {
  it('is nothing when subscriptions have not started (no subscription object)', () => {
    expect(getSubscriptionState({ id: 1, subscription: null })).toEqual({ status: null, viewOnly: false });
    expect(getSubscriptionState({ id: 1 })).toEqual({ status: null, viewOnly: false });
    expect(getSubscriptionState(null)).toEqual({ status: null, viewOnly: false });
  });

  it('is view-only for NOT_STARTED and READ_ONLY, as the backend sends them', () => {
    expect(getSubscriptionState(withStatus('NOT_STARTED'))).toEqual({ status: 'NOT_STARTED', viewOnly: true });
    expect(getSubscriptionState(withStatus('READ_ONLY'))).toEqual({ status: 'READ_ONLY', viewOnly: true });
  });

  it('is writable for TRIAL, ACTIVE, GRACE and EXEMPT', () => {
    for (const status of ['TRIAL', 'ACTIVE', 'GRACE', 'EXEMPT']) {
      expect(getSubscriptionState(withStatus(status))).toEqual({ status, viewOnly: false });
      expect(isFarmWritable(withStatus(status))).toBe(true);
    }
    expect(isFarmWritable(withStatus('NOT_STARTED'))).toBe(false);
  });

  it('passes an unknown status through without making the farm view-only', () => {
    expect(getSubscriptionState(withStatus('PAUSED'))).toEqual({ status: 'PAUSED', viewOnly: false });
  });
});

describe('SUBSCRIPTION_REFUSALS', () => {
  it('lists the two codes of errors.md with their HTTP status', () => {
    expect(SUBSCRIPTION_REFUSALS).toEqual({
      SUBSCRIPTION_READ_ONLY: { httpStatus: 402, status: 'READ_ONLY' },
      SUBSCRIPTION_NOT_STARTED: { httpStatus: 403, status: 'NOT_STARTED' },
    });
  });
});

describe('notStartedPrompt', () => {
  const notStarted = (flags) => ({ subscription: { status: 'NOT_STARTED' }, account_flags: flags });

  it('is verify_phone for the owner the backend names, ask_owner for everyone else', () => {
    expect(notStartedPrompt(notStarted({ is_farm_owner: true }))).toBe('verify_phone');
    expect(notStartedPrompt(notStarted({ is_farm_owner: false }))).toBe('ask_owner');
  });

  it('is ask_owner when the backend sends no owner flag, whatever the role', () => {
    expect(notStartedPrompt({ ...notStarted({}), role: 'FARMER' })).toBe('ask_owner');
    expect(notStartedPrompt({ subscription: { status: 'NOT_STARTED' }, role: 'FARMER' })).toBe('ask_owner');
  });

  it('is null unless the farm is NOT_STARTED', () => {
    expect(notStartedPrompt({ subscription: { status: 'TRIAL' }, account_flags: { is_farm_owner: true } })).toBeNull();
    expect(notStartedPrompt({ subscription: null })).toBeNull();
  });
});

describe('isFarmOwner and forFarmOwner', () => {
  it('is the owner only when the backend says so', () => {
    expect(isFarmOwner({ account_flags: { is_farm_owner: true } })).toBe(true);
    expect(isFarmOwner({ account_flags: { is_farm_owner: false } })).toBe(false);
    expect(isFarmOwner({ role: 'FARMER', account_flags: {} })).toBe(false);
    expect(isFarmOwner(null)).toBe(false);
  });

  it('picks the owner words for the owner, the shared words otherwise or when there are none', () => {
    const owner = { account_flags: { is_farm_owner: true } };
    expect(forFarmOwner(owner, 'mine', 'shared')).toBe('mine');
    expect(forFarmOwner(owner, undefined, 'shared')).toBe('shared');
    expect(forFarmOwner({ account_flags: {} }, 'mine', 'shared')).toBe('shared');
  });
});

describe('subscriptionNotice', () => {
  const PAY = 'subscription.pay';
  const farm = (status, daysLeft, capabilities = []) => ({ subscription: { status, days_left: daysLeft }, capabilities });

  it('is nothing for ACTIVE, EXEMPT, an unknown status or no subscription', () => {
    for (const user of [farm('ACTIVE', 20, [PAY]), farm('EXEMPT', null), farm('SOMETHING_NEW', 3), { subscription: null }, null]) {
      expect(subscriptionNotice(user)).toBeNull();
    }
  });

  it('keeps a trial quiet until the backend says TRIAL_PROMINENT_DAYS or fewer are left', () => {
    expect(TRIAL_PROMINENT_DAYS).toBe(7);
    expect(subscriptionNotice(farm('TRIAL', 8))).toEqual({ kind: 'trial', daysLeft: 8, prominent: false, canPay: false });
    expect(subscriptionNotice(farm('TRIAL', 7, [PAY]))).toEqual({ kind: 'trial', daysLeft: 7, prominent: true, canPay: true });
    expect(subscriptionNotice(farm('TRIAL', 1)).prominent).toBe(true);
  });

  it('never invents days_left: a missing one stays null and the trial stays quiet', () => {
    expect(subscriptionNotice(farm('TRIAL', undefined))).toEqual({ kind: 'trial', daysLeft: null, prominent: false, canPay: false });
  });

  it('reports grace and read-only with who may pay, from subscription.pay only', () => {
    expect(subscriptionNotice(farm('GRACE', 3, [PAY]))).toEqual({ kind: 'grace', daysLeft: 3, canPay: true });
    expect(subscriptionNotice(farm('READ_ONLY', 0, [PAY]))).toEqual({ kind: 'read_only', canPay: true });
    expect(subscriptionNotice({ ...farm('READ_ONLY', 0), role: 'FARMER' })).toEqual({ kind: 'read_only', canPay: false });
  });

  it('passes NOT_STARTED through to notStartedPrompt', () => {
    const user = { subscription: { status: 'NOT_STARTED' }, account_flags: { is_farm_owner: true } };
    expect(subscriptionNotice(user)).toEqual({ kind: 'not_started', prompt: 'verify_phone' });
  });

  it('canPayForFarm reads the capability, never the role', () => {
    expect(canPayForFarm({ capabilities: [PAY] })).toBe(true);
    expect(canPayForFarm({ role: 'FARMER', capabilities: [] })).toBe(false);
    expect(canPayForFarm({ role: 'FARMER' })).toBe(false);
  });
});
