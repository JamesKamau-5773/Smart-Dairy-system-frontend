import React, { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../AuthContext';
import apiClient from '../../lib/apiClient';
import { authApi, normalizeSessionUser, splitRecoveryCodes } from '../../lib/backendApi';
import { clearSession, loadSession, saveSession } from '../../lib/sessionStore';

void React;

vi.mock('../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, authApi: { ...actual.authApi, me: vi.fn() } };
});

// The platform admin before and after two-factor (docs/platform-admin.md).
const meFields = { id: 1, name: 'Platform Admin', role: 'SUPER_ADMIN', tenant_id: 'tenant_1', cooperative_id: 'tenant_1', tenant_type: 'single', farm_id: null, page_access: [], is_platform_admin: true, mfa_enrolled: true };
const preTwoFactor = normalizeSessionUser({ ...meFields, mfa_verified: false, access_token: 'pre-2fa-token' });
// The verify answer: a login-shaped body with a NEW token.
const verifyAnswer = normalizeSessionUser({ ...meFields, mfa_verified: true, access_token: 'post-2fa-token' }, { allowCookieSession: true });

function Probe() {
  const { currentUser, adoptSession } = useAuth();
  const [result, setResult] = useState(null);
  return (
    <>
      <p>{currentUser ? `token:${currentUser.token}` : 'signed out'}</p>
      <button type="button" onClick={async () => setResult(await adoptSession(verifyAnswer))}>replace</button>
      {result && <p>{`replaced:${result.token}:${result.mfa_verified}`}</p>}
    </>
  );
}

// The Authorization header a request would carry, read from the request interceptor.
async function sentAuthorization() {
  const response = await apiClient.get('/probe', { adapter: async (config) => ({ data: config.headers.Authorization ?? null, status: 200, statusText: 'OK', headers: {}, config }) });
  return response.data;
}

describe('the token from 2FA replaces the pre-2FA one everywhere', () => {
  beforeEach(async () => {
    await clearSession();
    sessionStorage.clear();
    await saveSession(preTwoFactor);
    // /me never returns a token: the real authApi.me keeps the one the request was made with
    // (the stored one). It reports `mfa_verified` for that token.
    authApi.me.mockImplementation(async () => {
      const stored = JSON.parse(sessionStorage.getItem('jivu_user'));
      return normalizeSessionUser({ ...meFields, token: stored.token, mfa_verified: stored.token === 'post-2fa-token' });
    });
  });
  afterEach(cleanup);

  it('stores only the new token and sends only the new token afterwards', async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(await screen.findByText('token:pre-2fa-token')).toBeTruthy();
    expect(await sentAuthorization()).toBe('Bearer pre-2fa-token');

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'replace' })); });

    // The verify answer is the whole verified session (BR-038): stored as it came, no /me read.
    expect(await screen.findByText('replaced:post-2fa-token:true')).toBeTruthy();
    expect(authApi.me).toHaveBeenCalledTimes(1);
    expect(screen.getByText('token:post-2fa-token')).toBeTruthy();
    expect(JSON.parse(sessionStorage.getItem('jivu_user')).token).toBe('post-2fa-token');
    expect((await loadSession()).token).toBe('post-2fa-token');
    expect(await sentAuthorization()).toBe('Bearer post-2fa-token');
    expect(JSON.stringify(await loadSession())).not.toContain('pre-2fa-token');
  });
});

describe('recovery codes', () => {
  it('come back beside the session, never inside it', () => {
    const { session, recoveryCodes } = splitRecoveryCodes({ ...meFields, mfa_verified: true, access_token: 'post-2fa-token', recovery_codes: ['abcde-fghjk', 'bcdef-ghjkm'] });
    expect(recoveryCodes).toEqual(['abcde-fghjk', 'bcdef-ghjkm']);
    expect(session.token).toBe('post-2fa-token');
    expect(session).not.toHaveProperty('recovery_codes');
  });
});
