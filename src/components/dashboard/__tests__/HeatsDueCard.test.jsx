import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HeatsDueCard from '../HeatsDueCard';
import { breedingApi } from '../../../lib/backendApi';
import { FARM_HAND_CAPABILITIES, FARM_HAND_PAGE_ACCESS, OWNER_CAPABILITIES, OWNER_PAGE_ACCESS } from '../../../test/capabilities';

const auth = vi.hoisted(() => ({ currentUser: null }));
vi.mock('../../../hooks/useTenant', () => ({ useTenant: () => ({ tenantId: 't1', farmId: 'f1' }) }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, breedingApi: { ...actual.breedingApi, heatsDue: vi.fn() } };
});

const DAISY = { cow_id: 42, name: 'Daisy', tag_number: 'KE-042', window_start: '2026-12-01', window_end: '2026-12-03', days_until_start: -1, is_open: true, basis: 'heat' };

const renderCard = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter><HeatsDueCard /></MemoryRouter>
  </QueryClientProvider>,
);

beforeEach(() => {
  vi.clearAllMocks();
  breedingApi.heatsDue.mockResolvedValue({ asOf: '2026-12-02', days: 7, count: 1, items: [DAISY] });
});
afterEach(cleanup);

describe('Dashboard: heat alerts card', () => {
  it('links the owner (breeding page) to AI & Pregnancy', async () => {
    auth.currentUser = { id: 1, role: 'FARMER', page_access: OWNER_PAGE_ACCESS, capabilities: OWNER_CAPABILITIES };
    renderCard();

    expect((await screen.findByRole('link', { name: 'Daisy · KE-042' })).getAttribute('href')).toBe('/operations/animal/42');
    expect(screen.getByText('1 cow')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open AI & Pregnancy' }).getAttribute('href')).toBe('/operations/breeding');
  });

  it('shows a farm hand the alerts without the breeding page link', async () => {
    auth.currentUser = { id: 7, role: 'FARM_HAND', page_access: FARM_HAND_PAGE_ACCESS, capabilities: FARM_HAND_CAPABILITIES };
    renderCard();

    expect(await screen.findByText('In her heat window now, until 03 Dec.')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Open AI & Pregnancy' })).toBeNull();
  });

  it('asks for nothing and shows nothing without the capability', () => {
    auth.currentUser = { id: 1, role: 'FARMER', page_access: OWNER_PAGE_ACCESS, capabilities: [] };
    const { container } = renderCard();

    expect(breedingApi.heatsDue).not.toHaveBeenCalled();
    expect(container.textContent).toBe('');
  });
});
