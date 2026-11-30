import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../AuthContext';
import { authApi } from '../../lib/backendApi';
import { clearSession, loadSession } from '../../lib/sessionStore';
import { ACCESS_REFUSED_EVENT, SESSION_EXPIRED_EVENT, SUBSCRIPTION_REFUSED_EVENT } from '../../lib/sessionEvents';

void React;

vi.mock('../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, authApi: { ...actual.authApi, me: vi.fn(), login: vi.fn() } };
});

vi.mock('../../lib/sessionStore', () => ({
  loadSession: vi.fn(),
  saveSession: vi.fn(async (session) => session),
  clearSession: vi.fn(async () => {}),
  readActiveSession: vi.fn(() => null),
}));

const queue = vi.hoisted(() => ({ resumeHeld: vi.fn(async () => ({ synced: 0 })) }));
vi.mock('../../lib/offlineQueue', () => ({ default: queue }));

const savedSession = { id: 7, name: 'Wanjiru', role: 'FARMER', tenant_id: 'tenant_1', farm_id: 'f1', token: 'saved-token' };

function Probe() {
  const { currentUser, isLoading, sessionExpired, expiredReason, endedReason, farmUnavailable } = useAuth();
  if (isLoading) return <p>loading</p>;
  return (
    <ul>
      <li>{currentUser ? `signed in to ${currentUser.tenant_id}` : 'signed out'}</li>
      <li>{sessionExpired ? `sheet: ${expiredReason}` : 'no sheet'}</li>
      <li>{endedReason ? `ended: ${endedReason}` : 'not ended'}</li>
      <li>{farmUnavailable ? 'farm unavailable' : 'farm ok'}</li>
    </ul>
  );
}

const fire = (name, detail) => act(async () => { window.dispatchEvent(new CustomEvent(name, { detail })); });

describe('a session the backend ended (401 UNAUTHENTICATED)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    loadSession.mockResolvedValue(savedSession);
    authApi.me.mockResolvedValue(savedSession);
    render(<AuthProvider><Probe /></AuthProvider>);
    await screen.findByText('signed in to tenant_1');
  });
  afterEach(cleanup);

  it.each(['expired', 'revoked', 'missing', 'invalid'])('keeps the page and asks to sign in again when the reason is %s', async (reason) => {
    await fire(SESSION_EXPIRED_EVENT, { reason });

    expect(screen.getByText(`sheet: ${reason}`)).toBeTruthy();
    expect(screen.getByText('signed in to tenant_1')).toBeTruthy();
    expect(clearSession).not.toHaveBeenCalled();
  });

  it.each(['tenant_missing', 'tenant_invalid', 'tenant_changed'])('signs out to the login page, saying why, when the reason is %s', async (reason) => {
    await fire(SESSION_EXPIRED_EVENT, { reason });

    expect(await screen.findByText('signed out')).toBeTruthy();
    expect(screen.getByText(`ended: ${reason}`)).toBeTruthy();
    expect(screen.getByText('no sheet')).toBeTruthy();
    expect(clearSession).toHaveBeenCalled();
  });

  it('sends the changes that waited for a sign-in once the server confirms the session', () => {
    expect(queue.resumeHeld).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }));
  });
});

describe('a refused action (403 FORBIDDEN)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    loadSession.mockResolvedValue(savedSession);
    authApi.me.mockResolvedValue(savedSession);
    render(<AuthProvider><Probe /></AuthProvider>);
    await screen.findByText('signed in to tenant_1');
  });
  afterEach(cleanup);

  it('says the farm is unavailable on tenant_mismatch (BR-036), without reading /me', async () => {
    const callsBefore = authApi.me.mock.calls.length;
    await fire(ACCESS_REFUSED_EVENT, { reason: 'tenant_mismatch' });

    expect(await screen.findByText('farm unavailable')).toBeTruthy();
    expect(authApi.me.mock.calls.length).toBe(callsBefore);
  });

  it('reads /me again on any other refusal, and never calls the farm unavailable', async () => {
    authApi.me.mockResolvedValue({ ...savedSession, tenant_id: 'tenant_2' });
    const callsBefore = authApi.me.mock.calls.length;
    await fire(ACCESS_REFUSED_EVENT, { reason: null });

    await waitFor(() => expect(authApi.me.mock.calls.length).toBe(callsBefore + 1));
    expect(await screen.findByText('signed in to tenant_2')).toBeTruthy();
    expect(screen.getByText('farm ok')).toBeTruthy();
  });
});

describe('a view-only farm’s refusal (402 SUBSCRIPTION_READ_ONLY, 403 SUBSCRIPTION_NOT_STARTED)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    loadSession.mockResolvedValue(savedSession);
    authApi.me.mockResolvedValue(savedSession);
    render(<AuthProvider><Probe /></AuthProvider>);
    await screen.findByText('signed in to tenant_1');
  });
  afterEach(cleanup);

  it.each(['SUBSCRIPTION_NOT_STARTED', 'SUBSCRIPTION_READ_ONLY'])('reads /me (one read at a time) for %s, and never treats it as a lost farm or session', async (code) => {
    const callsBefore = authApi.me.mock.calls.length;
    // Two writes refused at once: one read of /me.
    await act(async () => {
      window.dispatchEvent(new CustomEvent(SUBSCRIPTION_REFUSED_EVENT, { detail: { code } }));
      window.dispatchEvent(new CustomEvent(SUBSCRIPTION_REFUSED_EVENT, { detail: { code } }));
    });

    await waitFor(() => expect(authApi.me.mock.calls.length).toBe(callsBefore + 1));
    expect(screen.getByText('farm ok')).toBeTruthy();
    expect(screen.getByText('no sheet')).toBeTruthy();
  });
});

describe('keeping capabilities current', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
    loadSession.mockResolvedValue(savedSession);
    authApi.me.mockResolvedValue({ ...savedSession, capabilities: ['units.list'] });
    render(<AuthProvider><CapabilityProbe /></AuthProvider>);
    await screen.findByText('can: units.list');
  });
  afterEach(cleanup);

  it('reads /me again when the app comes back to the front, at most once in a while', async () => {
    const callsBefore = authApi.me.mock.calls.length;
    authApi.me.mockResolvedValue({ ...savedSession, capabilities: ['units.list', 'milk.release'] });

    await act(async () => { window.dispatchEvent(new Event('focus')); });
    await act(async () => { window.dispatchEvent(new Event('focus')); });

    expect(await screen.findByText('can: units.list, milk.release')).toBeTruthy();
    expect(authApi.me.mock.calls.length).toBe(callsBefore + 1);
  });

  it('takes the capabilities from the sign-in answer itself (BR-038), without reading /me', async () => {
    authApi.login.mockResolvedValue({ ...savedSession, token: 'new', capabilities: ['ledger.correct'] });
    const callsBefore = authApi.me.mock.calls.length;
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Sign in' })); });

    expect(await screen.findByText('can: ledger.correct')).toBeTruthy();
    expect(authApi.me.mock.calls.length).toBe(callsBefore);
  });
});

function CapabilityProbe() {
  const { currentUser, isLoading, login } = useAuth();
  if (isLoading) return <p>loading</p>;
  return (
    <>
      <p>{`can: ${(currentUser?.capabilities ?? []).join(', ')}`}</p>
      <button type="button" onClick={() => login({ login: '0712', password: 'x' })}>Sign in</button>
    </>
  );
}
