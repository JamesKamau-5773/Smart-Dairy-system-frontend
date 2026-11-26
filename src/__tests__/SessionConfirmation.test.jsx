import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { PlatformAdminRoute } from '../App';
import ConfirmedSessionGate from '../components/auth/ConfirmedSessionGate';
import Sidebar from '../layouts/Sidebar';
import { useAuth } from '../contexts/AuthContext';
import { COOP_ADMIN_CAPABILITIES } from '../test/capabilities';

void React;

vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../layouts/FarmSwitcher', () => ({ default: () => null }));
afterEach(cleanup);

const ALL_PAGES = ['dashboard', 'production', 'tasks', 'herd', 'member_admin'];
const savedAdmin = { id: 1, role: 'SUPER_ADMIN', tenant_type: 'single', tenant_id: 't1', cooperative_id: 't1', farm_id: null, page_access: [], is_platform_admin: true, mfa_enrolled: true, mfa_verified: true };
const coopAdmin = { id: 3, name: 'Coop Admin', role: 'ADMIN', tenant_type: 'cooperative', tenant_id: 't2', cooperative_id: 't2', farm_id: 'f2', farm_name: 'F2', page_access: ALL_PAGES, capabilities: COOP_ADMIN_CAPABILITIES };

function renderPlatform(auth) {
  useAuth.mockReturnValue({ isLoading: false, refreshUser: vi.fn(async () => auth.currentUser), ...auth });
  return render(
    <MemoryRouter initialEntries={['/platform']}>
      <Routes>
        <Route path="/platform" element={<PlatformAdminRoute><p>Platform home</p></PlatformAdminRoute>} />
        <Route path="/dashboard" element={<p>Farm dashboard</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('platform screens wait for /me', () => {
  it('shows nothing of the platform from a saved session until the server confirms it', () => {
    renderPlatform({ currentUser: savedAdmin, sessionConfirmed: false, sessionUnconfirmable: false });
    expect(screen.queryByText('Platform home')).toBeNull();
    expect(screen.getByText('Checking your account…')).toBeTruthy();
  });

  it('opens once /me has confirmed the platform admin', () => {
    renderPlatform({ currentUser: savedAdmin, sessionConfirmed: true });
    expect(screen.getByText('Platform home')).toBeTruthy();
  });

  it('says a connection is needed when /me cannot be reached, and retries', () => {
    const refreshUser = vi.fn(async () => savedAdmin);
    renderPlatform({ currentUser: savedAdmin, sessionConfirmed: false, sessionUnconfirmable: true, refreshUser });
    expect(screen.getByText('This page needs an internet connection')).toBeTruthy();
    expect(screen.queryByText('Platform home')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /try again|retry/i }));
    expect(refreshUser).toHaveBeenCalled();
  });

  it('sends a saved "platform admin" that /me says is a farm user to the farm', () => {
    renderPlatform({ currentUser: { ...coopAdmin, is_platform_admin: false }, sessionConfirmed: true });
    expect(screen.queryByText('Platform home')).toBeNull();
  });
});

describe('admin screens wait for /me; farm pages do not', () => {
  it('holds member onboarding until the role is confirmed', () => {
    useAuth.mockReturnValue({ currentUser: coopAdmin, sessionConfirmed: false, sessionUnconfirmable: false, refreshUser: vi.fn() });
    render(<ConfirmedSessionGate><p>Member onboarding</p></ConfirmedSessionGate>);
    expect(screen.queryByText('Member onboarding')).toBeNull();
  });

  it('shows the Member Onboarding link only after /me confirms the role', () => {
    // Desktop sidebar, every section unfolded (they start folded).
    window.matchMedia = (query) => ({ matches: query === '(min-width: 768px)', addEventListener() {}, removeEventListener() {} });
    const renderSidebar = (sessionConfirmed) => {
      useAuth.mockReturnValue({ currentUser: coopAdmin, sessionConfirmed });
      const result = render(<MemoryRouter><Sidebar /></MemoryRouter>);
      screen.queryAllByRole('button', { name: /^Toggle .* section$/ }).forEach((button) => fireEvent.click(button));
      return result;
    };
    const { unmount } = renderSidebar(false);
    expect(screen.queryAllByRole('link', { name: 'Member Onboarding' })).toHaveLength(0);
    // Farm links still show from the saved session (offline use).
    expect(screen.getAllByRole('link', { name: 'Cow Register' }).length).toBeGreaterThan(0);
    unmount();

    renderSidebar(true);
    expect(screen.getAllByRole('link', { name: 'Member Onboarding' }).length).toBeGreaterThan(0);
    delete window.matchMedia;
  });
});
