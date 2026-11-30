import { describe, expect, it } from 'vitest';
import { getSubscriptionState, isFarmWritable, SUBSCRIPTION_REFUSALS } from '../subscription';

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
