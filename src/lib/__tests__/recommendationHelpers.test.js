import { describe, expect, it, vi } from 'vitest';
import { offlineFailureMessage } from '../offlinePolicy';
import { getMpesaCodeError } from '../validation';
import offlineQueue from '../offlineQueue';
import apiClient from '../apiClient';

describe('offlineFailureMessage', () => {
  it('says plainly that nothing happened when the request never reached the server', () => {
    expect(offlineFailureMessage({ code: 'ERR_NETWORK' }, 'Nobody was paid and nothing was changed.'))
      .toBe('No internet connection. Nobody was paid and nothing was changed. Try again when you’re back online.');
  });

  it('defers to the server message when the server answered', () => {
    expect(offlineFailureMessage({ response: { status: 422 } }, 'x')).toBeNull();
  });
});

describe('getMpesaCodeError', () => {
  it.each(['SBK7X2Y9QZ', ' sbk7x2y9qz ', ''])('accepts %j', (value) => {
    expect(getMpesaCodeError(value)).toBeNull();
  });

  it.each(['abc', 'SBK7X2Y9Q', 'SBK7X2Y9QZ1', 'SBK7-2Y9QZ'])('rejects %j with a fix hint', (value) => {
    expect(getMpesaCodeError(value)).toMatch(/10 letters and numbers/);
  });
});

describe('offline queue and expired sessions', () => {
  const sessionEnded = () => Object.assign(new Error('Unauthorized'), {
    response: { status: 401, data: { code: 'UNAUTHENTICATED', error: 'Token has expired', details: { reason: 'expired' } } },
  });

  it('keeps a change on the phone as "sign in to save" (never "needs attention") when the session ended', async () => {
    sessionStorage.setItem('jivu_user', JSON.stringify({ id: 7, tenant_id: 11, farm_id: 13 }));
    for (const entry of await offlineQueue.getAll()) await offlineQueue.remove(entry.id);
    await offlineQueue.enqueue({ cowId: 'C-1', volume: 4, session: 'morning', milkingDate: '2026-06-02' });
    await offlineQueue.enqueue({ cowId: 'C-2', volume: 5, session: 'morning', milkingDate: '2026-06-02' });
    const request = vi.spyOn(apiClient, 'request').mockRejectedValue(sessionEnded());

    await offlineQueue.flush();
    const entries = await offlineQueue.getAll();

    // The first refusal stops the run: the second change isn't sent into the same 401.
    expect(request).toHaveBeenCalledTimes(1);
    expect(entries[0]).toMatchObject({ status: 'HELD', heldFor: 'SIGN_IN' });
    expect(entries[0].nextAttemptAt).toBeNull();
    expect(entries.some((entry) => entry.status === 'NEEDS_ATTENTION')).toBe(false);

    // Not retried on a timer while signed out.
    await offlineQueue.flush();
    expect(request).toHaveBeenCalledTimes(2);
    expect((await offlineQueue.getAll())[0]).toMatchObject({ status: 'HELD', heldFor: 'SIGN_IN' });

    vi.restoreAllMocks();
    for (const entry of await offlineQueue.getAll()) await offlineQueue.remove(entry.id);
  });

  it('sends the waiting changes once the farmer has signed in again', async () => {
    sessionStorage.setItem('jivu_user', JSON.stringify({ id: 7, tenant_id: 11, farm_id: 13 }));
    for (const entry of await offlineQueue.getAll()) await offlineQueue.remove(entry.id);
    await offlineQueue.enqueue({ cowId: 'C-1', volume: 4, session: 'morning', milkingDate: '2026-06-02' });
    const request = vi.spyOn(apiClient, 'request').mockRejectedValueOnce(sessionEnded()).mockResolvedValue({ data: {} });
    await offlineQueue.flush();
    expect((await offlineQueue.getAll())[0]).toMatchObject({ status: 'HELD', heldFor: 'SIGN_IN' });

    await offlineQueue.resumeHeld({ id: 7, subscription: null });

    expect(request).toHaveBeenCalledTimes(2);
    expect(await offlineQueue.getAll()).toHaveLength(0);
    vi.restoreAllMocks();
  });
});
