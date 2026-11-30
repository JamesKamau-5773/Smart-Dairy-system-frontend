import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../AuthContext';
import { authApi } from '../../lib/backendApi';
import { clearSession, loadSession } from '../../lib/sessionStore';

void React;

vi.mock('../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, authApi: { ...actual.authApi, me: vi.fn() } };
});

vi.mock('../../lib/sessionStore', () => ({
  loadSession: vi.fn(),
  saveSession: vi.fn(async (session) => session),
  clearSession: vi.fn(async () => {}),
}));

const savedSession = { id: 7, name: 'Wanjiru', role: 'FARMER', tenant_id: 't1', farm_id: 'f1', token: 'saved-token' };

function SessionProbe() {
  const { currentUser, isLoading, sessionConfirmed, sessionUnconfirmable } = useAuth();
  if (isLoading) return <p>loading</p>;
  return (
    <>
      <p>{currentUser ? `signed in as ${currentUser.name}` : 'signed out'}</p>
      <p>{sessionConfirmed ? 'confirmed' : sessionUnconfirmable ? 'unconfirmable' : 'unconfirmed'}</p>
    </>
  );
}

const renderProvider = () => render(<AuthProvider><SessionProbe /></AuthProvider>);

describe('AuthProvider session bootstrap', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loadSession.mockResolvedValue(savedSession);
  });
  afterEach(cleanup);

  it('opens from the saved session before the server answers', async () => {
    authApi.me.mockReturnValue(new Promise(() => {}));
    renderProvider();

    expect(await screen.findByText('signed in as Wanjiru')).toBeTruthy();
  });

  it.each([
    ['no network', Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' })],
    ['a timeout', Object.assign(new Error('timeout'), { code: 'ECONNABORTED' })],
    ['a server error', Object.assign(new Error('Server Error'), { response: { status: 503 } })],
  ])('keeps the farmer signed in when verification fails with %s', async (_, error) => {
    authApi.me.mockRejectedValue(error);
    renderProvider();

    await waitFor(() => expect(authApi.me).toHaveBeenCalled());
    expect(await screen.findByText('signed in as Wanjiru')).toBeTruthy();
    expect(clearSession).not.toHaveBeenCalled();
  });

  it.each([401, 403])('signs out when the server rejects the saved token with %s', async (status) => {
    authApi.me.mockRejectedValue(Object.assign(new Error('Rejected'), { response: { status } }));
    renderProvider();

    expect(await screen.findByText('signed out')).toBeTruthy();
    expect(clearSession).toHaveBeenCalled();
  });

  it('refreshes the session from the server when verification succeeds', async () => {
    authApi.me.mockResolvedValue({ ...savedSession, name: 'Wanjiru Kamau' });
    renderProvider();

    expect(await screen.findByText('signed in as Wanjiru Kamau')).toBeTruthy();
  });
});

describe('AuthProvider start-up for the platform admin', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('takes the session from /me alone (BR-038), the platform admin before two-factor too', async () => {
    loadSession.mockResolvedValue(null);
    authApi.me.mockResolvedValue({ id: 1, name: 'Platform Admin', role: 'SUPER_ADMIN', cookie_session: true, tenant_id: 'tenant_1', is_platform_admin: true, mfa_enrolled: true, mfa_verified: false });
    renderProvider();

    expect(await screen.findByText('signed in as Platform Admin')).toBeTruthy();
    expect(authApi.me).toHaveBeenCalledTimes(1);
  });
});

describe('confirming the saved session against /me', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loadSession.mockResolvedValue(savedSession);
  });
  afterEach(cleanup);

  it('opens from storage unconfirmed, then confirmed once /me answers', async () => {
    let answer;
    authApi.me.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    renderProvider();
    expect(await screen.findByText('signed in as Wanjiru')).toBeTruthy();
    expect(screen.getByText('unconfirmed')).toBeTruthy();

    answer({ ...savedSession, name: 'Wanjiru' });
    expect(await screen.findByText('confirmed')).toBeTruthy();
  });

  it('marks the session unconfirmable (not signed out) when /me cannot be reached', async () => {
    authApi.me.mockRejectedValue(Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' }));
    renderProvider();
    expect(await screen.findByText('unconfirmable')).toBeTruthy();
    expect(screen.getByText('signed in as Wanjiru')).toBeTruthy();
  });
});


describe('a sign-in answer is the whole session (BR-038)', () => {
  function LoginProbe() {
    const { currentUser, login } = useAuth();
    return (
      <>
        <p>{currentUser ? `caps:${(currentUser.capabilities ?? []).join(',')}` : 'signed out'}</p>
        <button type="button" onClick={() => login({ login: '0712345678', password: 'x' })}>sign in</button>
      </>
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();
    loadSession.mockResolvedValue(null);
    authApi.me.mockRejectedValue(Object.assign(new Error('no session'), { response: { status: 401 } }));
  });
  afterEach(cleanup);

  it('stores the login answer as it came, without reading /me again', async () => {
    const answer = { ...savedSession, token: 'new-token', capabilities: ['animals.create'], page_access: ['dashboard'] };
    const loginSpy = vi.spyOn(authApi, 'login').mockResolvedValue(answer);
    render(<AuthProvider><LoginProbe /></AuthProvider>);
    await screen.findByText('signed out');
    const callsBefore = authApi.me.mock.calls.length;

    screen.getByRole('button', { name: 'sign in' }).click();

    expect(await screen.findByText('caps:animals.create')).toBeTruthy();
    expect(authApi.me.mock.calls.length).toBe(callsBefore);
    loginSpy.mockRestore();
  });
});
