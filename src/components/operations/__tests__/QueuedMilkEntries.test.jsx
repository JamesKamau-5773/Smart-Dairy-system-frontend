import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import QueuedMilkEntries from '../QueuedMilkEntries';

void React;

const auth = vi.hoisted(() => ({ currentUser: null }));
const queue = vi.hoisted(() => ({ entries: [] }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 't1', farmId: null }) }));
vi.mock('../../../hooks/useOfflineQueue', () => ({ useOfflineQueue: () => ({ entries: queue.entries, online: true, flushing: false }) }));

const heldMilk = (heldFor) => ({
  id: 'q1',
  status: 'HELD',
  heldFor,
  createdAt: '2026-12-02T06:00:00Z',
  request: { method: 'POST', url: '/production/yield', data: { cow_id: 238, amount: 7.5, session: 'morning', milking_date: '2026-12-02' } },
});

const renderList = () => render(
  <QueryClientProvider client={new QueryClient()}>
    <QueuedMilkEntries />
  </QueryClientProvider>,
);

describe('QueuedMilkEntries: a milk record held for NOT_STARTED', () => {
  afterEach(() => {
    cleanup();
    auth.currentUser = null;
  });

  it('asks the owner the backend names to verify their phone', () => {
    auth.currentUser = { id: 1, account_flags: { is_farm_owner: true } };
    queue.entries = [heldMilk('SUBSCRIPTION_NOT_STARTED')];
    renderList();
    expect(screen.getByText('Verify your phone to save it.')).toBeTruthy();
    expect(screen.queryByText(/Waiting for the farm owner/)).toBeNull();
  });

  it.each([
    ['someone else', { is_farm_owner: false }],
    ['a session without the owner flag', {}],
  ])('tells %s it waits for the farm owner', (_who, flags) => {
    auth.currentUser = { id: 2, account_flags: flags };
    queue.entries = [heldMilk('SUBSCRIPTION_NOT_STARTED')];
    renderList();
    expect(screen.getByText('Waiting for the farm owner to verify their phone.')).toBeTruthy();
    expect(screen.queryByText('Verify your phone to save it.')).toBeNull();
  });

  it('keeps the sign-in words for a sign-in hold, owner or not', () => {
    auth.currentUser = { id: 1, account_flags: { is_farm_owner: true } };
    queue.entries = [heldMilk('SIGN_IN')];
    renderList();
    expect(screen.getByText('Sign in to save')).toBeTruthy();
  });
});

describe('QueuedMilkEntries: a milk record held for READ_ONLY', () => {
  afterEach(() => {
    cleanup();
    auth.currentUser = null;
  });

  it('shows "Renew to save" to whoever has subscription.pay', () => {
    auth.currentUser = { id: 1, capabilities: ['subscription.pay'] };
    queue.entries = [heldMilk('SUBSCRIPTION_READ_ONLY')];
    renderList();
    expect(screen.getByText('Renew to save')).toBeTruthy();
    expect(screen.queryByText('Waiting for the farm to be renewed')).toBeNull();
  });

  it.each([
    ['staff', { id: 2, role: 'FARM_HAND', capabilities: [] }],
    ['a FARMER without subscription.pay', { id: 3, role: 'FARMER', account_flags: { is_farm_owner: true }, capabilities: [] }],
  ])('tells %s it waits for the farm to be renewed', (_who, user) => {
    auth.currentUser = user;
    queue.entries = [heldMilk('SUBSCRIPTION_READ_ONLY')];
    renderList();
    expect(screen.getByText('Waiting for the farm to be renewed')).toBeTruthy();
    expect(screen.queryByText('Renew to save')).toBeNull();
  });
});
