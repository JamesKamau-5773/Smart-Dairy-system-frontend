import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryProvider, queryClient } from '../QueryProvider';
import offlineQueue from '../../lib/offlineQueue';
import apiClient from '../../lib/apiClient';
import OfflineQueueInspector from '../../components/ui/OfflineQueueInspector';
import Header from '../../layouts/Header';

void React;

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { id: 7, name: 'Wanjiru', role: 'FARMER' }, logout: vi.fn() }),
}));
vi.mock('../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 11, farmId: 13, activeFarm: { name: "Kamau's Farm" } }) }));

const saved = () => vi.spyOn(apiClient, 'request').mockResolvedValue({ status: 200, data: {} });
const refused = () => vi.spyOn(apiClient, 'request').mockRejectedValue(Object.assign(new Error('Refused'), {
  response: { status: 402, data: { code: 'SUBSCRIPTION_READ_ONLY', error: 'raw' } },
}));
const unreachable = () => vi.spyOn(apiClient, 'request').mockRejectedValue(Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' }));
const queueVerify = () => offlineQueue.enqueueRequest({ method: 'PATCH', url: '/production/yield/y0/verify', headers: { 'Idempotency-Key': 'k1' } });

async function clearQueue() {
  for (const entry of await offlineQueue.getAll()) await offlineQueue.remove(entry.id);
}

let refresh;
const watchRefresh = () => { refresh = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue(); };
// The queue's refresh reads every list again (no filter), once per answered flush.
const refreshedAll = () => refresh.mock.calls.filter((call) => call.length === 0).length;

beforeEach(async () => {
  sessionStorage.setItem('jivu_user', JSON.stringify({ id: 7, tenant_id: 11, farm_id: 13, token: 't' }));
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
  await clearQueue();
  watchRefresh();
});
afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await clearQueue();
});

const ANSWERS = [['saved', saved], ['refused (held)', refused]];

describe('the queue’s refresh runs after every flush the server answered, whatever started it', () => {
  it.each(ANSWERS)('automatic (startup or back online): %s', async (_label, answer) => {
    vi.stubGlobal('indexedDB', {});
    await queueVerify();
    answer();

    render(<QueryProvider><p>app</p></QueryProvider>);

    await waitFor(() => expect(refreshedAll()).toBe(1));
  });

  it.each(ANSWERS)('"Send now": %s', async (_label, answer) => {
    await queueVerify();
    answer();
    render(<QueryProvider><OfflineQueueInspector isOpen onClose={() => {}} /></QueryProvider>);

    const send = await screen.findByRole('button', { name: 'Send now' });
    await waitFor(() => expect(send.disabled).toBe(false));
    fireEvent.click(send);

    await waitFor(() => expect(refreshedAll()).toBe(1));
  });

  it.each(ANSWERS)('staying signed in from the header’s sign-out prompt: %s', async (_label, answer) => {
    await queueVerify();
    answer();
    render(<QueryProvider><MemoryRouter><Header /></MemoryRouter></QueryProvider>);

    fireEvent.click(screen.getByRole('button', { name: /Wanjiru/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /sign out/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Stay signed in' }));

    await waitFor(() => expect(refreshedAll()).toBe(1));
  });

  it('signing in again releases held changes and sends them', async () => {
    await queueVerify();
    refused();
    await offlineQueue.flush();
    vi.restoreAllMocks();
    watchRefresh();
    saved();
    render(<QueryProvider><p>app</p></QueryProvider>);

    await offlineQueue.resumeHeld({ id: 7, tenant_id: 11, farm_id: 13, subscription: { status: 'ACTIVE' } });

    await waitFor(() => expect(refreshedAll()).toBe(1));
  });

  it('does not refresh when the server was not reached', async () => {
    await queueVerify();
    unreachable();
    render(<QueryProvider><p>app</p></QueryProvider>);

    await offlineQueue.flush();

    expect(refreshedAll()).toBe(0);
  });
});
