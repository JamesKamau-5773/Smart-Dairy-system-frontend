import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import offlineQueue from '../offlineQueue';
import apiClient from '../apiClient';
import { update } from '../offlineMutationStore';

const refusal = (status, code) => Object.assign(new Error('Refused'), {
  response: { status, data: { code, error: 'raw backend text', details: { status: code.replace('SUBSCRIPTION_', '') } } },
});
const notStarted = () => refusal(403, 'SUBSCRIPTION_NOT_STARTED');
const readOnly = () => refusal(402, 'SUBSCRIPTION_READ_ONLY');
const session = (status) => ({ id: 7, tenant_id: 11, farm_id: 13, subscription: { status } });
const milk = (cowId) => ({ cowId, volume: 4, session: 'morning', milkingDate: '2026-11-30' });
const keyOf = (call) => call[0].headers['Idempotency-Key'];

async function clearQueue() {
  for (const entry of await offlineQueue.getAll()) await offlineQueue.remove(entry.id);
}

describe('offline queue: a view-only farm holds changes (one mechanism with the sign-in hold)', () => {
  beforeEach(async () => {
    sessionStorage.setItem('jivu_user', JSON.stringify({ id: 7, tenant_id: 11, farm_id: 13 }));
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
    await clearQueue();
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await clearQueue();
  });

  it('keeps a change refused with SUBSCRIPTION_NOT_STARTED: held, no timer, never needs attention', async () => {
    await offlineQueue.enqueue(milk('C-1'));
    await offlineQueue.enqueue(milk('C-2'));
    const request = vi.spyOn(apiClient, 'request').mockRejectedValue(notStarted());

    await offlineQueue.flush();
    const entries = await offlineQueue.getAll();

    // The farm refuses every write: the run stops at the first.
    expect(request).toHaveBeenCalledTimes(1);
    expect(entries[0]).toMatchObject({ status: 'HELD', heldFor: 'SUBSCRIPTION_NOT_STARTED', nextAttemptAt: null });
    expect(entries.some((entry) => entry.status === 'NEEDS_ATTENTION')).toBe(false);
  });

  it('holds a queued milk verify refused on replay, with its key, and reports the answer so lists refresh', async () => {
    await offlineQueue.enqueueRequest({ method: 'PATCH', url: '/production/yield/y0/verify', headers: { 'Idempotency-Key': 'verify-key-1' } });
    const request = vi.spyOn(apiClient, 'request').mockRejectedValue(readOnly());

    const result = await offlineQueue.flush();

    expect(keyOf(request.mock.calls[0])).toBe('verify-key-1');
    // The server answered: QueryProvider refreshes on `refused`, so the row shows its status again.
    expect(result).toMatchObject({ synced: 0, refused: 1 });
    expect((await offlineQueue.getAll())[0]).toMatchObject({ status: 'HELD', heldFor: 'SUBSCRIPTION_READ_ONLY' });
  });

  it('reports nothing refused when the connection drops on replay (no answer, nothing to refresh)', async () => {
    await offlineQueue.enqueueRequest({ method: 'PATCH', url: '/production/yield/y0/verify' });
    vi.spyOn(apiClient, 'request').mockRejectedValue(Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' }));

    expect(await offlineQueue.flush()).toMatchObject({ synced: 0, refused: 0 });
  });

  it('holds a 402 SUBSCRIPTION_READ_ONLY the same way, under its own reason', async () => {
    await offlineQueue.enqueue(milk('C-1'));
    vi.spyOn(apiClient, 'request').mockRejectedValue(readOnly());
    await offlineQueue.flush();
    expect((await offlineQueue.getAll())[0]).toMatchObject({ status: 'HELD', heldFor: 'SUBSCRIPTION_READ_ONLY' });
  });

  it('is not retried while the session still shows the farm view-only', async () => {
    await offlineQueue.enqueue(milk('C-1'));
    const request = vi.spyOn(apiClient, 'request').mockRejectedValue(notStarted());
    await offlineQueue.flush();

    await offlineQueue.resumeHeld(session('NOT_STARTED'));
    await offlineQueue.flush();

    expect(request).toHaveBeenCalledTimes(1);
    expect((await offlineQueue.getAll())[0]).toMatchObject({ status: 'HELD', heldFor: 'SUBSCRIPTION_NOT_STARTED' });
  });

  it('is sent once, with the same Idempotency-Key, when a session read shows the farm writable', async () => {
    await offlineQueue.enqueue(milk('C-1'));
    const request = vi.spyOn(apiClient, 'request').mockRejectedValueOnce(notStarted()).mockResolvedValue({ data: {} });
    await offlineQueue.flush();

    await offlineQueue.resumeHeld(session('TRIAL'));

    expect(request).toHaveBeenCalledTimes(2);
    expect(keyOf(request.mock.calls[1])).toBe(keyOf(request.mock.calls[0]));
    expect(await offlineQueue.getAll()).toHaveLength(0);
  });

  it('releases a sign-in hold with any session, a subscription hold only when writable', async () => {
    await offlineQueue.enqueue(milk('C-1'));
    await offlineQueue.enqueue(milk('C-2'));
    const [signIn, farm] = await offlineQueue.getAll();
    await update({ ...signIn, status: 'HELD', heldFor: 'SIGN_IN' });
    await update({ ...farm, status: 'HELD', heldFor: 'SUBSCRIPTION_NOT_STARTED' });
    const request = vi.spyOn(apiClient, 'request').mockResolvedValue({ data: {} });

    await offlineQueue.resumeHeld(session('NOT_STARTED'));

    expect(request).toHaveBeenCalledTimes(1);
    expect(await offlineQueue.getAll()).toEqual([expect.objectContaining({ id: farm.id, status: 'HELD', heldFor: 'SUBSCRIPTION_NOT_STARTED' })]);
  });

  it('reads a change stored as AWAITING_SIGN_IN as held for a sign-in, and releases it', async () => {
    await offlineQueue.enqueue(milk('C-1'));
    const [entry] = await offlineQueue.getAll();
    await update({ ...entry, status: 'AWAITING_SIGN_IN' });
    expect((await offlineQueue.getAll())[0]).toMatchObject({ status: 'HELD', heldFor: 'SIGN_IN' });

    const request = vi.spyOn(apiClient, 'request').mockResolvedValue({ data: {} });
    await offlineQueue.resumeHeld(session(null));
    expect(request).toHaveBeenCalledTimes(1);
    expect(await offlineQueue.getAll()).toHaveLength(0);
  });

  it('still marks a plain 403 FORBIDDEN as needing attention', async () => {
    await offlineQueue.enqueue(milk('C-1'));
    vi.spyOn(apiClient, 'request').mockRejectedValue(refusal(403, 'FORBIDDEN'));
    await offlineQueue.flush();
    expect((await offlineQueue.getAll())[0].status).toBe('NEEDS_ATTENTION');
  });
});
