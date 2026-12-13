import React from 'react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PlatformAdminRoute, ProtectedRoute } from '../App';
import PlatformRefusalRedirect from '../components/auth/PlatformRefusalRedirect';
import PlatformHomePage from '../pages/platform/PlatformHomePage';
import apiClient from '../lib/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { PLATFORM_REFUSED_EVENT } from '../lib/sessionEvents';

void React;

vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }));
// The platform page lists the M-Pesa payments to confirm; none here.
vi.mock('../lib/backendApi', async (importOriginal) => ({
  ...(await importOriginal()),
  paymentClaimsApi: { list: vi.fn(async () => []), approve: vi.fn(), reject: vi.fn() },
}));
afterEach(cleanup);

const admin = (fields) => ({ id: 1, name: 'Platform Admin', role: 'SUPER_ADMIN', tenant_type: 'single', tenant_id: 'tenant_1', cooperative_id: 'tenant_1', farm_id: null, page_access: [], is_platform_admin: true, ...fields });
const verified = admin({ mfa_enrolled: true, mfa_verified: true });
const unverified = admin({ mfa_enrolled: true, mfa_verified: false });
const farmer = { id: 2, role: 'FARMER', tenant_type: 'single', tenant_id: 'tenant_2', cooperative_id: 'tenant_2', farm_id: 'farm_2', page_access: ['dashboard'], is_platform_admin: false, mfa_enrolled: false, mfa_verified: false };

function renderApp(path, user, extra = {}) {
  useAuth.mockReturnValue({ currentUser: user, isLoading: false, sessionConfirmed: true, logout: vi.fn(), refreshUser: vi.fn(async () => user), ...extra });
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[path]}>
      <PlatformRefusalRedirect />
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/platform/two-factor" element={<p>Verify page</p>} />
        <Route path="/platform" element={<PlatformAdminRoute><PlatformHomePage /></PlatformAdminRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><p>Farm shell</p></ProtectedRoute>} />
        <Route path="/finance/ledger" element={<ProtectedRoute><p>Farm shell</p></ProtectedRoute>} />
      </Routes>
    </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('the platform admin never sees farm pages', () => {
  it.each(['/dashboard', '/finance/ledger'])('is sent from %s to the platform page', (path) => {
    renderApp(path, verified);
    expect(screen.queryByText('Farm shell')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Platform admin' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
  });

  it('is sent to two-factor first when this session has not passed it', () => {
    renderApp('/dashboard', unverified);
    expect(screen.getByText('Verify page')).toBeTruthy();
  });

  it('cannot open the platform page before two-factor', () => {
    renderApp('/platform', unverified);
    expect(screen.getByText('Verify page')).toBeTruthy();
  });

  it('keeps farm users out of the platform page and on their farm', () => {
    renderApp('/platform', farmer);
    expect(screen.getByText('Farm shell')).toBeTruthy();
    expect(screen.queryByText('Platform admin')).toBeNull();
  });
});

describe('403 PLATFORM_SCOPE and MFA_REQUIRED', () => {
  const refuse = (code) => apiClient.get('/herd', {
    adapter: async (config) => Promise.reject(Object.assign(new Error('Forbidden'), { config, response: { status: 403, data: { code, error: 'refused' }, headers: {}, config } })),
  });
  const settles = (promise) => Promise.race([promise.then(() => 'resolved', () => 'rejected'), new Promise((resolve) => setTimeout(() => resolve('pending'), 50))]);

  it('holds a farm request refused with PLATFORM_SCOPE (no error for the page) and announces it', async () => {
    const listener = vi.fn();
    window.addEventListener(PLATFORM_REFUSED_EVENT, listener);
    expect(await settles(refuse('PLATFORM_SCOPE'))).toBe('pending');
    expect(listener.mock.calls[0][0].detail).toEqual({ code: 'PLATFORM_SCOPE' });
    window.removeEventListener(PLATFORM_REFUSED_EVENT, listener);
  });

  it('still rejects every other 403, so pages show their usual message', async () => {
    expect(await settles(refuse('FORBIDDEN'))).toBe('rejected');
  });

  it('moves the platform admin to the platform page on PLATFORM_SCOPE', async () => {
    renderApp('/platform/two-factor', verified);
    act(() => { window.dispatchEvent(new CustomEvent(PLATFORM_REFUSED_EVENT, { detail: { code: 'PLATFORM_SCOPE' } })); });
    expect(await screen.findByRole('heading', { name: 'Platform admin' })).toBeTruthy();
  });

  it('re-reads /me on MFA_REQUIRED and goes to the step it names', async () => {
    const refreshUser = vi.fn(async () => unverified);
    renderApp('/platform', verified, { refreshUser });
    act(() => { window.dispatchEvent(new CustomEvent(PLATFORM_REFUSED_EVENT, { detail: { code: 'MFA_REQUIRED' } })); });
    await waitFor(() => expect(refreshUser).toHaveBeenCalled());
    expect(await screen.findByText('Verify page')).toBeTruthy();
  });
});
