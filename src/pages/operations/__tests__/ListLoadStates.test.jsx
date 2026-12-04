import React from 'react';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import YieldLog from '../productionLog';
import MedicalRecords from '../MedicalRecords';

void React;
afterEach(cleanup);

const api = vi.hoisted(() => ({
  listDailyYield: vi.fn(),
  listRecords: vi.fn(),
}));

vi.mock('../../../hooks/useTenant', () => ({
  useTenant: () => ({ tenantId: 'tenant_1', farmId: 'farm_1' }),
}));

// The milk log opens on the current year, its rows read from the newest month; a fixed today
// keeps its cache key stable.
vi.mock('../../../lib/localDate', async (importOriginal) => ({ ...(await importOriginal()), todayLocalIso: () => '2026-11-16' }));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { id: 1, role: 'FARMER', tenant_id: 'tenant_1', farm_id: 'farm_1' } }),
}));

vi.mock('../../../lib/backendApi', async (importOriginal) => {
  const actual = await importOriginal();
  const resolvesEmpty = () => vi.fn().mockResolvedValue([]);
  return {
    ...actual,
    productionApi: {
      listDailyYield: api.listDailyYield,
      summary: vi.fn().mockResolvedValue({}),
      getPeriodSummary: vi.fn().mockResolvedValue({}),
      getGroupTotals: vi.fn().mockResolvedValue({ groups: [] }),
      listMilkDispositions: resolvesEmpty(),
      listMilkDispositionsWithTotals: vi.fn().mockResolvedValue({ items: [], count: 0, totalLitres: null }),
      dailyYieldTotals: vi.fn().mockResolvedValue({ totalRecords: null, totalLitres: null, verified: null, pending: null, flagged: null, isolated: null }),
      createYield: resolvesEmpty(),
      deleteYield: resolvesEmpty(),
      verifyYield: resolvesEmpty(),
      createMilkDisposition: resolvesEmpty(),
    },
    safetyApi: { activeHardlocks: resolvesEmpty() },
    herdApi: { list: resolvesEmpty() },
    medicalApi: { listRecords: api.listRecords, createRecord: resolvesEmpty(), updateRecord: resolvesEmpty() },
  };
});

const networkError = () => Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK', isAxiosError: true });

function renderWithClient(ui, queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const screens = [
  {
    name: 'milk log',
    Page: YieldLog,
    load: api.listDailyYield,
    queryKey: ['production-yield-rows', 'tenant_1', 'farm_1', 'daily', { date_from: '2026-11-01', date_to: '2026-11-16' }],
    // One row per cow per farm day (BR-034), with the list's meta beside the rows.
    asResult: (rows) => ({ items: rows, farmToday: null, total: rows.length }),
    label: 'milk records',
    // The milk log's figures come from the period totals endpoint, not from the list.
    hasListStats: false,
    noResults: /No milk log entries match/i,
    firstTimeEmpty: /No milk recorded yet/i,
    firstTimeAction: /Record the first milking/i,
    cachedRow: { key: '2026-10-30|C-102', cow_id: 7, cow_tag: 'C-102', cow_name: 'Neema', day: '2026-10-30', total_litres: '12.5', sessions: { Morning: { id: 'y1', session: 'Morning', litres: '12.5', status: 'RECORDED' } } },
    cachedText: /Neema/,
  },
  {
    name: 'medical records',
    Page: MedicalRecords,
    load: api.listRecords,
    queryKey: ['medical-records', 'tenant_1', 'farm_1'],
    label: 'medical records',
    hasListStats: true,
    noResults: /No medical records match/i,
    firstTimeEmpty: /No medical records yet/i,
    firstTimeAction: /Log New Visit/i,
    cachedRow: { id: 12, cow: 'Mrembo · 005', date: '2026-09-23', diagnosis: 'Weight loss', vet: 'Dr. Njoroge', status: 'Closed', severity: 'Low' },
    cachedText: /Weight loss/,
  },
];

describe.each(screens)('$name list states', ({ Page, load, queryKey, label, hasListStats, noResults, firstTimeEmpty, firstTimeAction, cachedRow, cachedText, asResult = (rows) => rows }) => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows skeleton rows, not a "no results" message, while loading', () => {
    load.mockReturnValue(new Promise(() => {}));
    renderWithClient(<Page />);

    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.queryByText(noResults)).toBeNull();
    expect(screen.queryByText(firstTimeEmpty)).toBeNull();
  });

  it('explains a failed load and retries on request', async () => {
    load.mockRejectedValueOnce(networkError()).mockResolvedValueOnce(asResult([cachedRow]));
    renderWithClient(<Page />);

    // A page with a phone list beside its desktop table says it in both (CSS shows one).
    expect((await screen.findAllByText(`Couldn’t load ${label}.`)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/couldn’t reach the server/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(noResults)).toBeNull();
    expect(screen.queryByText('0.0 L')).toBeNull();
    if (hasListStats) expect(screen.getAllByText(`Not available until ${label} load`).length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: /try again/i })[0]);
    expect((await screen.findAllByText(cachedText)).length).toBeGreaterThan(0);
  });

  it('keeps cached rows visible when a refresh fails', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0 } } });
    queryClient.setQueryData(queryKey, asResult([cachedRow]));
    load.mockRejectedValue(networkError());
    renderWithClient(<Page />, queryClient);

    await waitFor(() => expect(load).toHaveBeenCalled());
    expect((await screen.findAllByText(new RegExp(`Showing ${label} saved on this phone`, 'i'))).length).toBeGreaterThan(0);
    expect(screen.getAllByText(cachedText).length).toBeGreaterThan(0);
  });

  it('says the list is not on this phone yet when offline with nothing cached', async () => {
    onlineManager.setOnline(false);
    try {
      renderWithClient(<Page />);
      expect((await screen.findAllByText(`You’re offline, and ${label} haven’t been saved on this phone yet.`)).length).toBeGreaterThan(0);
      expect(load).not.toHaveBeenCalled();
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('distinguishes a first-time empty list from filters that match nothing, and offers the first action', async () => {
    load.mockResolvedValue(asResult([]));
    renderWithClient(<Page />);

    expect((await screen.findAllByText(firstTimeEmpty)).length).toBeGreaterThan(0);
    expect(screen.queryByText(noResults)).toBeNull();
    expect(screen.getAllByRole('button', { name: firstTimeAction }).length).toBeGreaterThan(0);
  });
});
