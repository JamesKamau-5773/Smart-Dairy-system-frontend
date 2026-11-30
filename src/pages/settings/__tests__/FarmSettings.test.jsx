import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FarmSettings from '../FarmSettings';

const api = vi.hoisted(() => ({ get: vi.fn(), update: vi.fn() }));
const auth = vi.hoisted(() => ({ refreshUser: vi.fn() }));
const toast = vi.hoisted(() => Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }));
vi.mock('../../../lib/backendApi', async (importOriginal) => ({ ...(await importOriginal()), farmSettingsApi: api }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 't1', farmId: 'farm_3' }) }));
vi.mock('react-hot-toast', () => ({ default: toast }));

const renderPage = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
    <FarmSettings />
  </QueryClientProvider>,
);
const box = (name) => screen.getByRole('checkbox', { name });

describe('Farm settings: milking sessions (BR-034)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ farm_id: 'farm_3', milking_sessions: ['Morning', 'Evening'] });
    auth.refreshUser.mockResolvedValue({});
  });
  afterEach(cleanup);

  it('shows the sessions the farm milks, from the backend', async () => {
    renderPage();
    expect((await screen.findByRole('checkbox', { name: 'Morning' })).checked).toBe(true);
    expect(box('Afternoon').checked).toBe(false);
    expect(box('Evening').checked).toBe(true);
  });

  it('saves the choice in the day’s order and reads the session again', async () => {
    api.update.mockResolvedValue({ farm_id: 'farm_3', milking_sessions: ['Morning', 'Midday', 'Evening'] });
    renderPage();
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Afternoon' }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save sessions' })); });

    expect(api.update).toHaveBeenCalledWith({ milkingSessions: ['Morning', 'Midday', 'Evening'] });
    await waitFor(() => expect(auth.refreshUser).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith('Milking sessions saved.');
  });

  it('needs at least one session, and shows the backend’s field reason', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Morning' }));
    fireEvent.click(box('Evening'));
    fireEvent.click(screen.getByRole('button', { name: 'Save sessions' }));
    expect(screen.getByRole('alert').textContent).toBe('Choose at least one session.');
    expect(api.update).not.toHaveBeenCalled();

    api.update.mockRejectedValue(Object.assign(new Error('400'), { response: { status: 400, headers: {}, data: { code: 'VALIDATION_ERROR', error: 'x', fields: { milking_sessions: 'invalid' } } } }));
    fireEvent.click(box('Morning'));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save sessions' })); });
    expect(await screen.findByText('Check this value.')).toBeTruthy();
  });
});
