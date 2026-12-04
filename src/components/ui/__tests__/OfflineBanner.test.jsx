import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import offlineQueue from '../../../lib/offlineQueue';
import OfflineBanner from '../OfflineBanner';
import OfflineQueueInspector from '../OfflineQueueInspector';

void React;

const auth = vi.hoisted(() => ({ currentUser: null }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));

const setNavigatorOnline = (value) => {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => value });
};

async function clearQueue() {
  for (const entry of await offlineQueue.getAll()) await offlineQueue.remove(entry.id);
}

describe('OfflineBanner', () => {
  beforeEach(async () => {
    sessionStorage.setItem('jivu_user', JSON.stringify({ id: 7, tenant_id: 11, farm_id: 13, token: 't' }));
    await clearQueue();
    setNavigatorOnline(true);
  });
  afterEach(async () => {
    cleanup();
    setNavigatorOnline(true);
    auth.currentUser = null;
    await clearQueue();
  });

  it('renders nothing when online with nothing waiting', async () => {
    const { container } = render(<OfflineBanner />);
    await act(async () => {});
    expect(container.textContent).toBe('');
  });

  it('explains what still works while offline, including waiting changes', async () => {
    setNavigatorOnline(false);
    await offlineQueue.enqueue({ cowId: 'C-1', volume: 4, session: 'morning', milkingDate: '2026-06-02' });
    render(<OfflineBanner />);

    expect(await screen.findByText(/You’re offline\./)).toBeTruthy();
    expect(screen.getByText(/Payments and payroll need internet/)).toBeTruthy();
    expect(await screen.findByText(/1 saved change waiting to send/)).toBeTruthy();
  });

  it('switches to the offline message when the connection drops', async () => {
    render(<OfflineBanner />);
    await act(async () => {});
    expect(screen.queryByText(/You’re offline/)).toBeNull();

    setNavigatorOnline(false);
    act(() => { window.dispatchEvent(new Event('offline')); });
    expect(await screen.findByText(/You’re offline\./)).toBeTruthy();
  });

  it('calls out changes the server rejected', async () => {
    const id = await offlineQueue.enqueue({ cowId: 'C-1', volume: 4, session: 'morning', milkingDate: '2026-06-02' });
    const [entry] = (await offlineQueue.getAll()).filter((item) => item.id === id);
    const { update } = await import('../../../lib/offlineMutationStore');
    await update({ ...entry, status: 'NEEDS_ATTENTION', lastError: { message: 'Cow not found.' } });

    render(<OfflineBanner />);
    expect(await screen.findByText(/1 saved change couldn’t be sent and needs your attention/)).toBeTruthy();
  });

  const holdNotStarted = async () => {
    const id = await offlineQueue.enqueue({ cowId: 'C-1', volume: 4, session: 'morning', milkingDate: '2026-06-02' });
    const [entry] = (await offlineQueue.getAll()).filter((item) => item.id === id);
    const { update } = await import('../../../lib/offlineMutationStore');
    await update({ ...entry, status: 'HELD', heldFor: 'SUBSCRIPTION_NOT_STARTED', lastError: { status: 403, code: 'SUBSCRIPTION_NOT_STARTED' } });
  };

  const holdReadOnly = async () => {
    const id = await offlineQueue.enqueue({ cowId: 'C-1', volume: 4, session: 'morning', milkingDate: '2026-06-02' });
    const [entry] = (await offlineQueue.getAll()).filter((item) => item.id === id);
    const { update } = await import('../../../lib/offlineMutationStore');
    await update({ ...entry, status: 'HELD', heldFor: 'SUBSCRIPTION_READ_ONLY', lastError: { status: 402, code: 'SUBSCRIPTION_READ_ONLY' } });
  };

  it('asks whoever has subscription.pay to renew for a change held for READ_ONLY', async () => {
    auth.currentUser = { id: 7, account_flags: { is_farm_owner: false }, capabilities: ['subscription.pay'] };
    await holdReadOnly();

    render(<OfflineBanner />);
    expect(await screen.findByText(/1 saved change is kept on this phone\. Renew the subscription to save it\./)).toBeTruthy();
    expect(screen.queryByText(/needs your attention/)).toBeNull();
  });

  it('tells staff without subscription.pay a READ_ONLY change waits for the renewal, even the named owner', async () => {
    auth.currentUser = { id: 8, role: 'FARMER', account_flags: { is_farm_owner: true }, capabilities: [] };
    await holdReadOnly();

    render(<OfflineBanner />);
    expect(await screen.findByText(/1 saved change is kept on this phone until the farm’s subscription is renewed\./)).toBeTruthy();
    expect(screen.queryByText(/Renew the subscription to save/)).toBeNull();
  });

  it('asks the owner to verify their phone for a change held for NOT_STARTED, never needing attention', async () => {
    auth.currentUser = { id: 7, account_flags: { is_farm_owner: true } };
    await holdNotStarted();

    render(<OfflineBanner />);
    expect(await screen.findByText(/1 saved change is kept on this phone\. Verify your phone to save it\./)).toBeTruthy();
    expect(screen.queryByText(/Waiting for the farm owner/)).toBeNull();
    expect(screen.queryByText(/needs your attention/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Review/ }));
    expect(await screen.findByText('Not sent yet: it is sent once the farm owner’s phone number is verified.')).toBeTruthy();
  });

  it.each([
    ['someone else', { is_farm_owner: false }],
    ['a session without the owner flag', {}],
  ])('tells %s it waits for the farm owner', async (_who, flags) => {
    auth.currentUser = { id: 8, account_flags: flags };
    await holdNotStarted();

    render(<OfflineBanner />);
    expect(await screen.findByText(/1 saved change is kept on this phone\. Waiting for the farm owner to verify their phone\./)).toBeTruthy();
    expect(screen.queryByText(/Verify your phone to save/)).toBeNull();
  });

  it('names a change stored before HELD existed (AWAITING_SIGN_IN) as waiting for a sign-in', async () => {
    const id = await offlineQueue.enqueue({ cowId: 'C-1', volume: 4, session: 'morning', milkingDate: '2026-06-02' });
    const [entry] = (await offlineQueue.getAll()).filter((item) => item.id === id);
    const { update } = await import('../../../lib/offlineMutationStore');
    await update({ ...entry, status: 'AWAITING_SIGN_IN' });

    render(<OfflineBanner />);
    expect(await screen.findByText(/1 saved change is waiting for you to sign in/)).toBeTruthy();
  });
});

describe('OfflineQueueInspector removal', () => {
  beforeEach(async () => {
    sessionStorage.setItem('jivu_user', JSON.stringify({ id: 7, tenant_id: 11, farm_id: 13, token: 't' }));
    await clearQueue();
  });
  afterEach(async () => {
    cleanup();
    await clearQueue();
  });

  it('asks before removing an unsent change, and Keep leaves it queued', async () => {
    await offlineQueue.enqueue({ cowId: 'C-1', volume: 4, session: 'morning', milkingDate: '2026-06-02' });
    render(<OfflineQueueInspector isOpen onClose={vi.fn()} />);

    fireEvent.click(await screen.findByRole('button', { name: /remove milk record/i }));
    expect(screen.getByText('Remove this unsent change?')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(await offlineQueue.getAll()).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /remove milk record/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(async () => expect(await offlineQueue.getAll()).toHaveLength(0));
  });
});
