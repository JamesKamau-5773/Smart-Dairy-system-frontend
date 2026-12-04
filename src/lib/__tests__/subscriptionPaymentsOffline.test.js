import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import apiClient from '../apiClient';
import { subscriptionPaymentsApi } from '../backendApi';
import offlineQueue from '../offlineQueue';
import { isReplayableMutation } from '../offlinePolicy';

// A subscription payment prompts the payer's phone: sent later from a queue it would prompt again,
// long after the payer stopped waiting. It needs a connection now or it does not happen (Phase 4).
describe('subscription payments are never queued or replayed', () => {
  const defaultAdapter = apiClient.defaults.adapter;
  const offline = (config) => Promise.reject(Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK', config, request: {} }));

  beforeEach(async () => {
    sessionStorage.setItem('jivu_user', JSON.stringify({ id: 7, tenant_id: 11, farm_id: 13, token: 'test-token' }));
    const entries = await offlineQueue.getAll();
    await Promise.all(entries.map((entry) => offlineQueue.remove(entry.id)));
  });
  afterEach(() => {
    apiClient.defaults.adapter = defaultAdapter;
  });

  it.each([
    ['post', '/subscription/payments'],
    ['post', '/subscription/payments/41'],
  ])('%s %s is online-only, even with its own Idempotency-Key', (method, url) => {
    expect(isReplayableMutation({ method, url, headers: { 'Idempotency-Key': 'web:test' } })).toBe(false);
  });

  it('starting a payment without a connection fails, and nothing is saved to send later', async () => {
    apiClient.defaults.adapter = offline;
    await expect(subscriptionPaymentsApi.start({ plan: 'MONTHLY', phone: '0712345678' }, 'web:test'))
      .rejects.toMatchObject({ code: 'ERR_NETWORK' });
    expect(await offlineQueue.getAll()).toHaveLength(0);
  });
});
