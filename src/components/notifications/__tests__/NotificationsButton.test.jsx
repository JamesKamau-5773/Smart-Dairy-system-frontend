import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NotificationsButton from '../NotificationsButton';

const mocks = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));

vi.mock('../../../lib/apiClient', () => ({
  default: { get: mocks.get, patch: mocks.patch },
  resolveBackendAssetUrl: vi.fn(),
}));
vi.mock('../../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 't1', farmId: 'f1' }) }));
vi.mock('react-hot-toast', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));

// GET /api/v1/notifications: unread first, then newest, as the backend orders them.
const page1 = {
  items: [
    { id: 3, kind: 'heat_window_opens_today', message: 'Heat window for Malaika opens today.', cow_id: 46, breeding_log_id: null, related_date: '2026-12-02', created_at: '2026-12-02T05:00:00Z', read: false, read_at: null },
    { id: 1, kind: 'pregnancy_check_due', message: 'Pregnancy check due for Neema.', cow_id: 12, breeding_log_id: 88, related_date: '2026-12-01', created_at: '2026-11-30T05:00:00Z', read: false, read_at: null },
    { id: 2, kind: 'return_to_heat_check', message: 'Watch Zawadi for return to heat.', cow_id: 9, breeding_log_id: 70, related_date: '2026-11-20', created_at: '2026-11-25T05:00:00Z', read: true, read_at: '2026-11-26T05:00:00Z' },
  ],
  unread_count: 2,
  language: 'en',
  meta: { page: 1, per_page: 20, total: 4, pages: 2 },
};
const page2 = {
  items: [{ id: 4, kind: 'return_to_heat_check', message: 'Older notice.', cow_id: 5, breeding_log_id: 60, related_date: '2026-10-01', created_at: '2026-10-01T05:00:00Z', read: true, read_at: '2026-10-02T05:00:00Z' }],
  unread_count: 2,
  language: 'en',
  meta: { page: 2, per_page: 20, total: 4, pages: 2 },
};

function Location() {
  return <p data-testid="location">{useLocation().pathname}</p>;
}

function renderButton() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/dashboard']}>
        <NotificationsButton />
        <Routes><Route path="*" element={<Location />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const openPanel = async (label = 'Notifications, 2 unread') => {
  fireEvent.click(await screen.findByRole('button', { name: label }));
  return screen.findByRole('list', { name: 'Notifications' });
};

describe('NotificationsButton', () => {
  const originalOnLine = Object.getOwnPropertyDescriptor(window.navigator, 'onLine');

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.get.mockImplementation((url, { params }) => Promise.resolve({ data: params.page === 2 ? page2 : page1 }));
  });

  afterEach(() => {
    cleanup();
    if (originalOnLine) Object.defineProperty(window.navigator, 'onLine', originalOnLine);
    else delete window.navigator.onLine;
  });

  it('shows the backend’s unread count and lists the items in its order', async () => {
    renderButton();
    const list = await openPanel();

    expect(mocks.get).toHaveBeenCalledWith('/v1/notifications', { params: { page: 1, per_page: 20 } });
    const messages = within(list).getAllByRole('button').map((item) => item.textContent);
    expect(messages[0]).toContain('Heat window for Malaika opens today.');
    expect(messages[1]).toContain('Pregnancy check due for Neema.');
    expect(messages[2]).toContain('Watch Zawadi for return to heat.');
    expect(messages[0]).toContain('Unread');
    expect(messages[2]).not.toContain('Unread');
  });

  it('marks one read, takes the backend’s new count and opens the cow', async () => {
    mocks.patch.mockResolvedValue({ data: { ...page1.items[0], read: true, read_at: '2026-12-02T06:00:00Z', unread_count: 1 } });
    renderButton();
    const list = await openPanel();

    fireEvent.click(within(list).getByRole('button', { name: /Heat window for Malaika/ }));

    await waitFor(() => expect(mocks.patch).toHaveBeenCalledWith('/v1/notifications/3/read', undefined, { offline: 'never' }));
    expect(screen.getByTestId('location').textContent).toBe('/operations/animal/46');
    expect(await screen.findByRole('button', { name: 'Notifications, 1 unread' })).toBeTruthy();
  });

  it('opens the Breeding Hub for a notification about a breeding record', async () => {
    mocks.patch.mockResolvedValue({ data: { ...page1.items[1], read: true, unread_count: 1 } });
    renderButton();
    const list = await openPanel();

    fireEvent.click(within(list).getByRole('button', { name: /Pregnancy check due for Neema/ }));

    expect(screen.getByTestId('location').textContent).toBe('/operations/breeding');
  });

  it('marks all read and shows the backend’s count of zero', async () => {
    mocks.patch.mockResolvedValue({ data: { marked_read: 2, unread_count: 0 } });
    renderButton();
    await openPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));

    await waitFor(() => expect(mocks.patch).toHaveBeenCalledWith('/v1/notifications/read-all', undefined, { offline: 'never' }));
    expect(await screen.findByRole('button', { name: 'Notifications' })).toBeTruthy();
    await waitFor(() => expect(screen.queryByText(/^Unread:/)).toBeNull());
  });

  it('loads the next page on "Load more", after the first page', async () => {
    renderButton();
    const list = await openPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));

    expect(await within(list).findByRole('button', { name: /Older notice/ })).toBeTruthy();
    expect(mocks.get).toHaveBeenCalledWith('/v1/notifications', { params: { page: 2, per_page: 20 } });
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  });

  it('offline: still lists what was loaded and opens records, but marks nothing read', async () => {
    renderButton();
    const list = await openPanel();
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => false });
    act(() => { window.dispatchEvent(new Event('offline')); });

    expect(await screen.findByText(/You are offline/)).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Mark all as read' }).disabled).toBe(true);
    fireEvent.click(within(list).getByRole('button', { name: /Heat window for Malaika/ }));

    expect(mocks.patch).not.toHaveBeenCalled();
    expect(screen.getByTestId('location').textContent).toBe('/operations/animal/46');
  });
});
