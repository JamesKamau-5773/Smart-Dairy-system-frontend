import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useSubscriptionBannerNotice } from '../useSubscriptionBannerNotice';
import { useOfflineBannerNotice } from '../useOfflineBannerNotice';
import { useDemoBannerNotice } from '../useDemoBannerNotice';
import { usePhoneBannerNotice } from '../usePhoneBannerNotice';

const auth = vi.hoisted(() => ({ currentUser: null }));
const queue = vi.hoisted(() => ({ state: null }));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../useOfflineQueue', () => ({ useOfflineQueue: () => queue.state }));

const severityFor = (subscription) => {
  auth.currentUser = { id: 1, subscription, capabilities: ['subscription.pay'], account_flags: { phone_verified: true } };
  return renderHook(() => useSubscriptionBannerNotice()).result.current?.severity ?? null;
};

describe('each shell banner reports its severity through its hook', () => {
  it.each([
    ['READ_ONLY', {}, 'blocking'],
    ['NOT_STARTED', {}, 'blocking'],
    ['GRACE', { days_left: 2 }, 'warning'],
    ['TRIAL', { days_left: 7 }, 'warning'],
    ['TRIAL', { days_left: 8 }, 'info'],
    ['ACTIVE', {}, null],
    ['EXEMPT', {}, null],
  ])('subscription %s %j: %s', (status, extra, expected) => {
    expect(severityFor({ status, ...extra })).toBe(expected);
  });

  it.each([
    ['offline', { online: false, pendingCount: 0 }, 'warning'],
    ['changes that need attention', { needsAttentionCount: 1, pendingCount: 1 }, 'warning'],
    ['changes held for the farm', { heldCounts: { SUBSCRIPTION_READ_ONLY: 1 }, pendingCount: 1 }, 'warning'],
    ['changes waiting to send', { pendingCount: 2 }, 'info'],
    ['nothing to say', {}, null],
  ])('connection, %s: %s', (_case, state, expected) => {
    auth.currentUser = { id: 1, capabilities: [] };
    queue.state = { online: true, pendingCount: 0, needsAttentionCount: 0, heldCounts: {}, flushing: false, ...state };
    expect(renderHook(() => useOfflineBannerNotice()).result.current?.severity ?? null).toBe(expected);
  });

  it('demo and phone are info', () => {
    auth.currentUser = { id: 1, is_demo: true };
    expect(renderHook(() => useDemoBannerNotice()).result.current.severity).toBe('info');
    auth.currentUser = { id: 1, phone_number: null, account_flags: { needs_phone: true, phone_verified: false } };
    expect(renderHook(() => usePhoneBannerNotice()).result.current.severity).toBe('info');
  });
});
