import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FarmUnavailableSheet from '../FarmUnavailableSheet';

void React;

const auth = vi.hoisted(() => ({
  currentUser: { id: 7, role: 'FARMER', tenant_id: 'tenant_1', page_access: ['dashboard'] },
  farmUnavailable: true,
  dismissFarmUnavailable: vi.fn(),
  refreshUser: vi.fn(),
  logout: vi.fn(),
}));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../../lib/telemetry', () => ({ reportError: vi.fn() }));

const renderSheet = () => render(
  <MemoryRouter initialEntries={['/herd']}>
    <FarmUnavailableSheet />
    <Routes>
      <Route path="/herd" element={<p>at /herd</p>} />
      <Route path="/dashboard" element={<p>at /dashboard</p>} />
    </Routes>
  </MemoryRouter>,
);

describe('FarmUnavailableSheet (403 tenant_mismatch, BR-036)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('reads the account again on Continue, then opens the farm it now has', async () => {
    auth.refreshUser.mockResolvedValue({ id: 7, role: 'FARMER', tenant_id: 'tenant_2', page_access: ['dashboard'] });
    renderSheet();
    expect(screen.getByText('This farm is no longer available to you')).toBeTruthy();

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Continue' })); });

    expect(auth.refreshUser).toHaveBeenCalledTimes(1);
    expect(auth.dismissFarmUnavailable).toHaveBeenCalled();
    expect(screen.getByText('at /dashboard')).toBeTruthy();
  });

  it('stays open and says so when the account can’t be read', async () => {
    auth.refreshUser.mockRejectedValue(Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' }));
    renderSheet();

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Continue' })); });

    expect(screen.getByRole('alert').textContent).toContain('Couldn’t reach the server');
    expect(auth.dismissFarmUnavailable).not.toHaveBeenCalled();
    expect(screen.getByText('at /herd')).toBeTruthy();
  });
});
