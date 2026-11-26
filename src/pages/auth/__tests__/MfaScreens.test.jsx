import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import MfaEnrolPage from '../MfaEnrolPage';
import MfaVerifyPage from '../MfaVerifyPage';
import { useAuth } from '../../../contexts/AuthContext';
import { authApi } from '../../../lib/backendApi';

void React;

vi.mock('../../../contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    authApi: { ...actual.authApi, mfaStartEnrolment: vi.fn(), mfaConfirmEnrolment: vi.fn(), mfaVerify: vi.fn() },
  };
});
vi.mock('../../../lib/download', () => ({ downloadBlob: vi.fn() }));

afterEach(cleanup);

const apiError = (status, data = {}, headers = {}) => Object.assign(new Error('Request failed'), { response: { status, data, headers } });

// GET /api/auth/me for the platform admin at each step (docs/platform-admin.md).
const admin = (fields) => ({
  id: 1, role: 'SUPER_ADMIN', tenant_type: 'single', tenant_id: 'tenant_1', cooperative_id: 'tenant_1', farm_id: null,
  page_access: [], is_platform_admin: true, token: 'pre-2fa-token', ...fields,
});
const notEnrolled = admin({ mfa_enrolled: false, mfa_verified: false });
const enrolled = admin({ mfa_enrolled: true, mfa_verified: false });
const verified = admin({ mfa_enrolled: true, mfa_verified: true, token: 'post-2fa-token' });
const CODES = ['abcde-fghjk', 'bcdef-ghjkm', 'cdefg-hjkmn', 'defgh-jkmnp', 'efghj-kmnpq', 'fghjk-mnpqr', 'ghjkm-npqrs', 'hjkmn-pqrst', 'jkmnp-qrstu', 'kmnpq-rstuv'];

function LoginProbe() {
  const { state } = useLocation();
  return <p>Login page {state?.notice ?? ''}</p>;
}

let auth;
function renderAt(path, user) {
  auth = {
    currentUser: user,
    logout: vi.fn(async () => {}),
    refreshUser: vi.fn(async () => user),
    replaceSession: vi.fn(async (session) => session),
  };
  useAuth.mockImplementation(() => auth);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<LoginProbe />} />
        <Route path="/platform" element={<p>Platform home</p>} />
        <Route path="/platform/two-factor/setup" element={<MfaEnrolPage />} />
        <Route path="/platform/two-factor" element={<MfaVerifyPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const typeCode = (value, label = '6-digit code') => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = (name) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  vi.clearAllMocks();
  authApi.mfaStartEnrolment.mockResolvedValue({ secret: 'JBSWY3DPEHPK3PXPJBSWY3DP', otpauth_uri: 'otpauth://totp/Maziwa%20Smart:admin?secret=JBSWY3DPEHPK3PXPJBSWY3DP&issuer=Maziwa%20Smart' });
});

describe('enrolment → recovery codes → platform', () => {
  it('draws the QR code in the page and shows the key for typing in', async () => {
    renderAt('/platform/two-factor/setup', notEnrolled);
    const qr = await screen.findByRole('img', { name: /QR code/ });
    expect(qr.tagName.toLowerCase()).toBe('svg');
    expect(screen.getByTestId('totp-secret').textContent).toBe('JBSW Y3DP EHPK 3PXP JBSW Y3DP');
    // Nothing in the page loads an image from elsewhere (no external QR service).
    expect(document.querySelectorAll('img[src^="http"]').length).toBe(0);
  });

  it('confirms the code, stores the new session, and requires saving the codes before continuing', async () => {
    authApi.mfaConfirmEnrolment.mockResolvedValue({ session: verified, recoveryCodes: CODES });
    renderAt('/platform/two-factor/setup', notEnrolled);
    await screen.findByTestId('totp-secret');

    typeCode('12 34 56');
    submit('Turn on two-step sign-in');

    expect(await screen.findByRole('heading', { name: 'Save your recovery codes' })).toBeTruthy();
    expect(authApi.mfaConfirmEnrolment).toHaveBeenCalledWith('123456');
    expect(auth.replaceSession).toHaveBeenCalledWith(verified);
    const list = screen.getByRole('list', { name: 'Recovery codes' });
    expect([...list.querySelectorAll('li')].map((item) => item.textContent)).toEqual(CODES);

    const continueButton = screen.getByRole('button', { name: 'Continue' });
    await waitFor(() => expect(continueButton.hasAttribute('aria-busy')).toBe(false));
    expect(continueButton.disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('I’ve saved these codes somewhere safe'));
    expect(continueButton.disabled).toBe(false);
    fireEvent.click(continueButton);
    expect(await screen.findByText('Platform home')).toBeTruthy();
  });

  it('offers the codes as a text file', async () => {
    const { downloadBlob } = await import('../../../lib/download');
    authApi.mfaConfirmEnrolment.mockResolvedValue({ session: verified, recoveryCodes: CODES });
    renderAt('/platform/two-factor/setup', notEnrolled);
    await screen.findByTestId('totp-secret');
    typeCode('123456');
    submit('Turn on two-step sign-in');
    fireEvent.click(await screen.findByRole('button', { name: 'Download as text' }));

    const [blob, name] = downloadBlob.mock.calls[0];
    expect(name).toBe('maziwa-smart-recovery-codes.txt');
    // jsdom's Blob has no text(); read it the way a browser would.
    const text = await new Promise((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsText(blob); });
    CODES.forEach((code) => expect(text).toContain(code));
  });

  it('shows a wrong code next to the field and stays on the setup', async () => {
    authApi.mfaConfirmEnrolment.mockRejectedValue(apiError(401, { code: 'MFA_INVALID_CODE', error: 'That code is not valid.' }));
    renderAt('/platform/two-factor/setup', notEnrolled);
    await screen.findByTestId('totp-secret');
    typeCode('000000');
    submit('Turn on two-step sign-in');

    expect(await screen.findByText(/That code isn’t right/)).toBeTruthy();
    expect(auth.logout).not.toHaveBeenCalled();
    expect(auth.replaceSession).not.toHaveBeenCalled();
  });

  it('says plainly when the server has no 2FA configured', async () => {
    authApi.mfaStartEnrolment.mockRejectedValue(apiError(503, { code: 'MFA_NOT_CONFIGURED', error: 'not configured' }));
    renderAt('/platform/two-factor/setup', notEnrolled);
    expect(await screen.findByText(/isn’t set up on the server yet/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('sends a farm user away from the 2FA screens', () => {
    renderAt('/platform/two-factor/setup', { id: 9, role: 'FARMER', is_platform_admin: false, mfa_enrolled: false, mfa_verified: false });
    // MfaEnrolPage is behind PlatformAdminRoute in the app; on its own it follows /me, which has no 2FA step for farm users.
    expect(screen.queryByText('Save your recovery codes')).toBeNull();
  });
});

describe('verification on later sign-ins', () => {
  it('signs in with a code from the app and lands on the platform page with the new session', async () => {
    authApi.mfaVerify.mockResolvedValue({ session: verified });
    renderAt('/platform/two-factor', enrolled);
    typeCode('654321');
    submit('Sign in');

    expect(await screen.findByText('Platform home')).toBeTruthy();
    expect(authApi.mfaVerify).toHaveBeenCalledWith({ code: '654321' });
    expect(auth.replaceSession).toHaveBeenCalledWith(verified);
  });

  it('signs in with a recovery code instead', async () => {
    authApi.mfaVerify.mockResolvedValue({ session: verified });
    renderAt('/platform/two-factor', enrolled);
    fireEvent.click(screen.getByRole('button', { name: 'Use a recovery code instead' }));
    fireEvent.change(screen.getByLabelText('Recovery code'), { target: { value: ' abcde-fghjk ' } });
    submit('Sign in');

    expect(await screen.findByText('Platform home')).toBeTruthy();
    expect(authApi.mfaVerify).toHaveBeenCalledWith({ recoveryCode: 'abcde-fghjk' });
  });

  it('words a wrong recovery code as such', async () => {
    authApi.mfaVerify.mockRejectedValue(apiError(401, { code: 'MFA_INVALID_CODE', error: 'used' }));
    renderAt('/platform/two-factor', enrolled);
    fireEvent.click(screen.getByRole('button', { name: 'Use a recovery code instead' }));
    fireEvent.change(screen.getByLabelText('Recovery code'), { target: { value: 'abcde-fghjk' } });
    submit('Sign in');
    expect(await screen.findByText('That recovery code isn’t valid or was already used.')).toBeTruthy();
  });

  it('shows when the admin can try again after too many attempts (429)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-23T14:30:00+03:00'));
    authApi.mfaVerify.mockRejectedValue(apiError(429, { code: 'RATE_LIMITED', error: 'Too many' }, { 'retry-after': '240' }));
    renderAt('/platform/two-factor', enrolled);
    typeCode('111111');
    submit('Sign in');

    const message = await screen.findByText(/Too many attempts\. You can try again at/);
    const expected = new Intl.DateTimeFormat('en-KE', { hour: '2-digit', minute: '2-digit' }).format(new Date('2026-11-23T14:34:00+03:00'));
    expect(message.textContent).toContain(expected);
    // The countdown starts on the render after the error.
    expect((await screen.findByRole('button', { name: /Try again in 240s/ })).disabled).toBe(true);
    vi.useRealTimers();
  });

  it('sends the admin back to log in when the pre-2FA session has expired', async () => {
    authApi.mfaVerify.mockRejectedValue(apiError(401, { code: 'UNAUTHENTICATED', error: 'Token has expired', details: { reason: 'expired' } }));
    renderAt('/platform/two-factor', enrolled);
    typeCode('222222');
    submit('Sign in');

    expect(await screen.findByText('Login page twoFactorTimedOut')).toBeTruthy();
    expect(auth.logout).toHaveBeenCalled();
    expect(auth.replaceSession).not.toHaveBeenCalled();
  });

  it('goes to enrolment when /me says the authenticator is not set up', () => {
    renderAt('/platform/two-factor', notEnrolled);
    expect(screen.getByRole('heading', { name: 'Set up two-step sign-in' })).toBeTruthy();
  });
});
