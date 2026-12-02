import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HerdsmanView from '../HerdsmanView';

const mocks = vi.hoisted(() => ({
  heatsDue: vi.fn(),
  listPlans: vi.fn(),
  user: null,
}));

vi.mock('../../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 't1', farmId: 'f1' }) }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ currentUser: mocks.user }) }));
vi.mock('../../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    routineApi: { listPlans: mocks.listPlans, savePlans: vi.fn() },
    breedingApi: { ...actual.breedingApi, heatsDue: mocks.heatsDue },
  };
});

const renderView = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter><HerdsmanView /></MemoryRouter>
  </QueryClientProvider>,
);

describe('Farm Task View: heat alerts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listPlans.mockResolvedValue([]);
    mocks.heatsDue.mockResolvedValue({
      as_of: '2026-12-02',
      days: 7,
      count: 1,
      items: [{ cow_id: 46, name: 'Malaika', tag_number: 'KE 0046', window_start: '2026-12-01', window_end: '2026-12-03', days_until_start: -1, is_open: true, basis: 'observed_heat' }],
    });
  });

  afterEach(cleanup);

  it('lists the heats due and links each cow by its cow_id, not by its label', async () => {
    // A supervisor opens /tasks and has the breeding page by default.
    mocks.user = { id: 3, role: 'FARM_SUPERVISOR', page_access: ['production', 'tasks', 'herd', 'breeding'] };
    renderView();

    const link = await screen.findByRole('link', { name: 'Malaika · KE 0046' });
    // The label starts with "Malaika": parsing it would have linked to /operations/animal/Malaika.
    expect(link.getAttribute('href')).toBe('/operations/animal/46');
    expect(screen.getByText('Open now')).toBeTruthy();
    expect(screen.getByText('1 alert')).toBeTruthy();
    expect(mocks.heatsDue).toHaveBeenCalledWith(7);
  });

  it('does not ask for heats due, and shows no alerts, for a farm hand without the breeding page', async () => {
    mocks.user = { id: 4, role: 'FARM_HAND', page_access: ['production', 'tasks', 'herd', 'feeding'] };
    renderView();

    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
    expect(mocks.heatsDue).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'Needs attention' })).toBeNull();
    expect(screen.queryByText('Active alerts')).toBeNull();
  });

  it('hides the alerts when the backend refuses (403)', async () => {
    mocks.user = { id: 5, role: 'FARM_SUPERVISOR', page_access: ['tasks', 'breeding'] };
    mocks.heatsDue.mockRejectedValue(Object.assign(new Error('Forbidden'), { response: { status: 403, data: { code: 'FORBIDDEN' } } }));
    renderView();

    await vi.waitFor(() => expect(mocks.heatsDue).toHaveBeenCalled());
    await vi.waitFor(() => expect(screen.queryByRole('heading', { name: 'Needs attention' })).toBeNull());
    expect(mocks.heatsDue).toHaveBeenCalledTimes(1);
  });
});
