import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import PlatformSessionWatcher from '../components/auth/PlatformSessionWatcher';
import { useAuth } from '../contexts/AuthContext';
import { authApi } from '../lib/backendApi';
import { SESSION_EXPIRED_EVENT } from '../lib/sessionEvents';

void React;

vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, authApi: { ...actual.authApi, me: vi.fn() } };
});

const NOW = new Date('2026-11-24T10:00:00Z');
const in30min = new Date(NOW.getTime() + 30 * 60 * 1000).toISOString();
const verified = { id: 1, role: 'SUPER_ADMIN', is_platform_admin: true, mfa_enrolled: true, mfa_verified: true, session_expires_at: in30min };
const farmer = { id: 2, role: 'FARMER', is_platform_admin: false, mfa_enrolled: false, mfa_verified: false, session_expires_at: in30min };
const expired = () => Object.assign(new Error('expired'), { response: { status: 401, data: { msg: 'Token has expired' } } });

function LoginProbe() {
  const { state } = useLocation();
  return <p>Login page {state?.notice ?? ''}</p>;
}

let logout;
function renderWatcher(user) {
  logout = vi.fn(async () => {});
  useAuth.mockReturnValue({ currentUser: user, logout });
  return render(
    <MemoryRouter initialEntries={['/platform']}>
      <PlatformSessionWatcher />
      <Routes>
        <Route path="/platform" element={<p>Platform home</p>} />
        <Route path="/login" element={<LoginProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.clearAllMocks();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('the platform admin’s 30-minute session', () => {
  it('asks the server at the expiry time and returns to login with a message, no toasts', async () => {
    const toastSpy = vi.spyOn(toast, 'error');
    authApi.me.mockRejectedValue(expired());
    renderWatcher(verified);

    await act(async () => { await vi.advanceTimersByTimeAsync(29 * 60 * 1000); });
    expect(authApi.me).not.toHaveBeenCalled();
    expect(screen.getByText('Platform home')).toBeTruthy();

    await act(async () => { await vi.advanceTimersByTimeAsync(2 * 60 * 1000); });
    expect(authApi.me).toHaveBeenCalledTimes(1);
    expect(logout).toHaveBeenCalled();
    expect(screen.getByText('Login page platformSessionEnded')).toBeTruthy();
    expect(toastSpy).not.toHaveBeenCalled();
  });

  it('keeps the session while the server still accepts it (fast phone clock), checking again later', async () => {
    authApi.me.mockResolvedValueOnce(verified).mockRejectedValueOnce(expired());
    renderWatcher(verified);
    await act(async () => { await vi.advanceTimersByTimeAsync(31 * 60 * 1000); });
    expect(screen.getByText('Platform home')).toBeTruthy();

    await act(async () => { await vi.advanceTimersByTimeAsync(60 * 1000); });
    expect(screen.getByText('Login page platformSessionEnded')).toBeTruthy();
  });

  it('ends the session on any 401 the app sees', async () => {
    renderWatcher(verified);
    await act(async () => { window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT)); });
    expect(logout).toHaveBeenCalled();
    expect(screen.getByText('Login page platformSessionEnded')).toBeTruthy();
  });

  it('says the sign-in timed out when two-factor was never passed', async () => {
    renderWatcher({ ...verified, mfa_verified: false });
    await act(async () => { window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT)); });
    expect(screen.getByText('Login page twoFactorTimedOut')).toBeTruthy();
  });

  it('leaves farm users to the existing session-expired sheet', async () => {
    renderWatcher(farmer);
    await act(async () => { window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT)); });
    await act(async () => { await vi.advanceTimersByTimeAsync(31 * 60 * 1000); });
    expect(logout).not.toHaveBeenCalled();
    expect(authApi.me).not.toHaveBeenCalled();
    expect(screen.getByText('Platform home')).toBeTruthy();
  });
});
