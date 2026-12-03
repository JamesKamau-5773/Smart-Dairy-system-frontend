import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Header from '../Header';

const auth = vi.hoisted(() => ({ currentUser: null }));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ currentUser: auth.currentUser, logout: vi.fn() }) }));
vi.mock('../../hooks/useTenant', () => ({ useTenant: () => ({ activeFarm: { name: "Kamau's Farm" } }) }));

const openMenu = (user, path = '/dashboard') => {
  auth.currentUser = user;
  render(<MemoryRouter initialEntries={[path]}><Header /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: /Account and settings/ }));
};

describe('Header: the subscription page link', () => {
  afterEach(cleanup);

  it('is in the account menu for subscription.pay', () => {
    openMenu({ id: 7, name: 'Wanjiru', role: 'FARM_ADMIN', capabilities: ['subscription.pay'] });
    expect(screen.getByRole('menuitem', { name: 'Subscription' }).getAttribute('href')).toBe('/settings/subscription');
  });

  it('is not there without subscription.pay, whatever the role', () => {
    openMenu({ id: 8, name: 'Otieno', role: 'FARMER', capabilities: [] });
    expect(screen.queryByRole('menuitem', { name: 'Subscription' })).toBeNull();
  });

  it('titles the page from its copy', () => {
    openMenu({ id: 7, name: 'Wanjiru', role: 'FARMER', capabilities: ['subscription.pay'] }, '/settings/subscription');
    expect(document.title).toMatch(/^Subscription/);
  });
});
