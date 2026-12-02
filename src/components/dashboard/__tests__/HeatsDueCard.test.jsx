import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HeatsDueCard from '../HeatsDueCard';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  user: { id: 1, role: 'FARMER', page_access: ['breeding'] },
}));

vi.mock('../../../lib/apiClient', () => ({
  default: { get: mocks.get },
  resolveBackendAssetUrl: vi.fn(),
}));
vi.mock('../../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 't1', farmId: 'f1' }) }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ currentUser: mocks.user }) }));

// GET /api/v1/breeding/heats-due?days=7, soonest first.
const heatsDue = {
  as_of: '2026-12-02',
  days: 7,
  count: 2,
  items: [
    { cow_id: 46, name: 'Malaika', tag_number: 'KE-0046', window_start: '2026-12-01', window_end: '2026-12-03', days_until_start: -1, is_open: true, basis: 'observed_heat' },
    { cow_id: 12, name: 'Neema', tag_number: 'KE-0012', window_start: '2026-12-05', window_end: '2026-12-06', days_until_start: 3, is_open: false, basis: 'ai_service' },
  ],
};

function renderCard() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><HeatsDueCard /></MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('HeatsDueCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = { id: 1, role: 'FARMER', page_access: ['breeding'] };
    mocks.get.mockResolvedValue({ data: heatsDue });
  });

  afterEach(cleanup);

  it('shows the backend’s count, and an open window as "Open now" and an upcoming one in days', async () => {
    renderCard();

    expect(await screen.findByText('Open now')).toBeTruthy();
    expect(mocks.get).toHaveBeenCalledWith('/v1/breeding/heats-due', { params: { days: 7 } });
    expect(screen.getByRole('heading', { name: 'Heats due (next 7 days)' })).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText('Opens in 3 days')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Malaika · KE-0046' }).getAttribute('href')).toBe('/operations/animal/46');
    expect(screen.getByRole('link', { name: 'Open Breeding Hub' }).getAttribute('href')).toBe('/operations/breeding');
  });

  it('asks nothing and shows nothing without the breeding page (a farm hand by default)', () => {
    mocks.user = { id: 2, role: 'FARM_HAND', page_access: ['production', 'tasks', 'herd', 'feeding'] };
    const { container } = renderCard();

    expect(container.textContent).toBe('');
    expect(mocks.get).not.toHaveBeenCalled();
  });

  it('shows nothing when the backend refuses (403), without retrying', async () => {
    mocks.get.mockRejectedValue(Object.assign(new Error('Forbidden'), { response: { status: 403, data: { code: 'FORBIDDEN' } } }));
    const { container } = renderCard();

    await waitFor(() => expect(container.textContent).toBe(''));
    expect(mocks.get).toHaveBeenCalledTimes(1);
  });
});
