import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Header from '../Header';

const auth = vi.hoisted(() => ({ currentUser: null }));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: auth.currentUser, logout: vi.fn() }),
}));
vi.mock('../../hooks/useTenant', () => ({ useTenant: () => ({ activeFarm: { name: "Kamau's Farm" } }) }));
// The entry itself (its list and count) is tested on its own; here only whether the header shows it.
vi.mock('../../components/notifications/NotificationsButton', () => ({
  default: () => <button type="button">Notifications</button>,
}));

const renderHeader = (user) => {
  auth.currentUser = user;
  return render(<MemoryRouter initialEntries={['/dashboard']}><Header /></MemoryRouter>);
};

describe('Header notifications entry', () => {
  afterEach(cleanup);

  it('is shown when the backend lists notifications.view for the user', () => {
    renderHeader({ id: 7, name: 'Wanjiru', role: 'FARMER', capabilities: ['notifications.view'] });
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeTruthy();
  });

  it('is hidden without notifications.view, whatever the role', () => {
    renderHeader({ id: 8, name: 'Otieno', role: 'FARM_HAND', capabilities: ['tasks.complete'] });
    expect(screen.queryByRole('button', { name: 'Notifications' })).toBeNull();
    cleanup();
    renderHeader({ id: 9, name: 'Achieng', role: 'FARMER' });
    expect(screen.queryByRole('button', { name: 'Notifications' })).toBeNull();
  });
});
