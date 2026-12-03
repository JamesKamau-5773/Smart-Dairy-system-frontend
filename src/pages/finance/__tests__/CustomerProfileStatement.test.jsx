import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CustomerProfile from '../CustomerProfile';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  allowed: new Set(['reports.financial']),
}));

vi.mock('../../../lib/apiClient', () => ({
  default: { get: mocks.get, post: vi.fn(), put: vi.fn(), delete: vi.fn() },
  resolveBackendAssetUrl: vi.fn(),
}));

vi.mock('../../../hooks/useCan', () => ({ useCan: () => (action) => mocks.allowed.has(action) }));

// The farm's day from the session (`farm_today`).
vi.mock('../../../lib/localDate', async (importOriginal) => ({
  ...(await importOriginal()),
  farmToday: () => '2026-12-02',
}));

vi.mock('../../../components/finance/DeliveryModal', () => ({ default: () => null }));

function renderProfile() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/finance/customers/12']}>
        <Routes>
          <Route path="/finance/customers/:customerId" element={<CustomerProfile />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('CustomerProfile statement download', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.allowed = new Set(['reports.financial']);
    mocks.get.mockImplementation((url) => {
      if (url === '/finance/customers/12') return Promise.resolve({ data: { id: 12, name: 'Wanjiku Dairy', account_balance: '1500.00' } });
      if (url.startsWith('/reports/')) return new Promise(() => {});
      return Promise.resolve({ data: { items: [] } });
    });
  });

  afterEach(cleanup);

  it('asks for this buyer’s statement, from the first of the month to the farm’s today', async () => {
    renderProfile();
    expect(await screen.findByRole('heading', { name: 'Statement' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'PDF' }));

    await waitFor(() => expect(mocks.get).toHaveBeenCalledWith('/reports/buyer-statement', {
      params: { buyer_id: '12', start_date: '2026-12-01', end_date: '2026-12-02', format: 'pdf' },
      responseType: 'blob',
    }));
    expect(screen.getByRole('button', { name: 'Preparing…' }).disabled).toBe(true);
  });

  it('shows no statement download without the backend’s reports.financial capability', async () => {
    mocks.allowed = new Set();
    renderProfile();

    expect(await screen.findByRole('heading', { name: 'Wanjiku Dairy' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Statement' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull();
  });
});
