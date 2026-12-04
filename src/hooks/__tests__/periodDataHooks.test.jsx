import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLedgerData } from '../useLedgerData';
import { useProductionData } from '../useProductionData';
import { useMoneyFlowSeries } from '../useMoneyFlowSeries';

void React;
afterEach(cleanup);

const api = vi.hoisted(() => ({
  listLedgerEntries: vi.fn(),
  ledgerSummary: vi.fn(),
  ledgerGroupTotals: vi.fn(),
  listDailyYield: vi.fn(),
  dailyYieldTotals: vi.fn(),
  productionSummary: vi.fn(),
  productionGroupTotals: vi.fn(),
}));

vi.mock('../useTenant', () => ({ useTenant: () => ({ tenantId: 'tenant-1', farmId: 'farm-1' }) }));
vi.mock('../../lib/backendApi', () => ({
  financeApi: { listLedgerEntries: api.listLedgerEntries },
  ledgerApi: { getSummary: api.ledgerSummary, getGroupTotals: api.ledgerGroupTotals },
  productionApi: { listDailyYield: api.listDailyYield, dailyYieldTotals: api.dailyYieldTotals, getPeriodSummary: api.productionSummary, getGroupTotals: api.productionGroupTotals },
}));

const wrapper = ({ children }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
);

beforeEach(() => {
  vi.clearAllMocks();
  api.listLedgerEntries.mockResolvedValue({ items: [{ id: 1 }], meta: { total: 563 } });
  api.ledgerSummary.mockResolvedValue({ label: 'Nov 2026', current: { income: '1740000', expenses: '0', net: '1740000', unpaid: '0', count: 3 } });
  api.ledgerGroupTotals.mockResolvedValue({ groups: [{ level: 'day', key: '2026-11-06', count: 2, income: '100', expenses: '50', net: '50' }] });
  api.listDailyYield.mockResolvedValue({ items: [{ key: 'k1' }], farmToday: '2026-11-16', total: 1 });
  api.dailyYieldTotals.mockResolvedValue({ totalRecords: 2, cowDays: 1, sessionCounts: { Morning: 2, Midday: 0 } });
  api.productionSummary.mockResolvedValue({ label: 'Nov 2026', current: { litres: '246.0', entries: 36 } });
  api.productionGroupTotals.mockResolvedValue({ groups: [] });
});

describe('useLedgerData', () => {
  it('requests rows and group totals with the same filters and range, and reads the KPIs from the rows response', async () => {
    api.listLedgerEntries.mockResolvedValue({
      items: [{ id: 1 }],
      meta: { total: 563 },
      summary: { recognized_sales: 2200, posted_costs: 500, net_profit: 1700, customer_credit: 636, outstanding_receivables: 1600, profit_margin_pct: '77.3' },
    });
    const { result } = renderHook(() => useLedgerData({
      filters: { type: 'revenue', category: 'all', search: 'Auntie' },
      range: { from: '2026-10-01', to: '2026-10-15' },
    }), { wrapper });

    await waitFor(() => expect(result.current.rows.loadState).toBe('ready'));
    const shared = { type: 'revenue', search: 'Auntie', date_from: '2026-10-01', date_to: '2026-10-15' };
    expect(api.listLedgerEntries).toHaveBeenCalledWith({ per_page: 100, farm_id: 'farm-1', tenant_id: 'tenant-1', ...shared, search_query: 'Auntie' });
    expect(api.ledgerGroupTotals).toHaveBeenCalledWith({ ...shared, levels: 'year,month,day' });
    // The KPI cards come with the rows: no separate summary request.
    expect(api.ledgerSummary).not.toHaveBeenCalled();
    expect(result.current.rows.total).toBe(563);
    expect(result.current.kpis.data).toEqual({
      totalSales: 2200, postedCosts: 500, netProfit: 1700, customerCredit: 636, unpaidMoney: 1600, profitMarginPct: '77.3',
    });
  });

  it('drops "all" filters and sends only the range when nothing else is chosen', async () => {
    const range = { from: '2026-11-01', to: '2026-11-16' };
    renderHook(() => useLedgerData({ filters: { type: 'all', category: 'all', search: '' }, range }), { wrapper });
    await waitFor(() => expect(api.listLedgerEntries).toHaveBeenCalled());
    const dates = { date_from: '2026-11-01', date_to: '2026-11-16' };
    expect(api.listLedgerEntries).toHaveBeenCalledWith({ per_page: 100, farm_id: 'farm-1', tenant_id: 'tenant-1', ...dates });
    expect(api.ledgerGroupTotals).toHaveBeenCalledWith({ ...dates, levels: 'year,month,day' });
  });
});

describe('useProductionData', () => {
  it('requests rows, counts, group totals and the strip with the same filters and day', async () => {
    const { result } = renderHook(() => useProductionData({
      filters: { search: 'Neema', session: 'Morning' },
      range: { from: '2026-11-07', to: '2026-11-07' },
    }), { wrapper });

    await waitFor(() => expect(result.current.rows.loadState).toBe('ready'));
    const shared = { search: 'Neema', session: 'Morning', date_from: '2026-11-07', date_to: '2026-11-07' };
    expect(api.listDailyYield).toHaveBeenCalledWith(shared);
    expect(api.dailyYieldTotals).toHaveBeenCalledWith(shared);
    expect(api.productionGroupTotals).toHaveBeenCalledWith({ ...shared, levels: 'year,month,day' });
    expect(api.productionSummary).toHaveBeenCalledWith({ ...shared, period: 'year', anchor: '2026-11-07' });
    expect(result.current.rows.data).toEqual([{ key: 'k1' }]);
    // The farm's day comes with the rows (BR-035); the cow-days matching and the sessions with
    // records come from the counts, for the whole range (BR-034).
    expect(result.current.rows.farmToday).toBe('2026-11-16');
    await waitFor(() => expect(result.current.rows.total).toBe(1));
    expect(result.current.rows.sessionsWithRecords).toEqual(['Morning']);
  });

  it('drops the "all" session and sends only the range', async () => {
    renderHook(() => useProductionData({ filters: { search: '', session: 'all' }, range: { from: '2026-11-01', to: '2026-11-16' } }), { wrapper });
    await waitFor(() => expect(api.listDailyYield).toHaveBeenCalled());
    expect(api.listDailyYield).toHaveBeenCalledWith({ date_from: '2026-11-01', date_to: '2026-11-16' });
    expect(api.productionSummary).toHaveBeenCalledWith({ period: 'year', anchor: '2026-11-01', date_from: '2026-11-01', date_to: '2026-11-16' });
  });

  it('asks for no summary when the range crosses a year, and says so (BR-021)', async () => {
    const { result } = renderHook(() => useProductionData({ filters: { search: '', session: 'all' }, range: { from: '2025-12-01', to: '2026-01-15' } }), { wrapper });
    await waitFor(() => expect(api.listDailyYield).toHaveBeenCalled());
    // The rows: the range's newest month; the counts: the whole range.
    expect(api.listDailyYield.mock.calls).toEqual([[{ date_from: '2026-01-01', date_to: '2026-01-15' }]]);
    expect(api.dailyYieldTotals).toHaveBeenCalledWith({ date_from: '2025-12-01', date_to: '2026-01-15' });
    expect(result.current.summary.unsupported).toBe(true);
    expect(api.productionSummary).not.toHaveBeenCalled();
  });
});

describe('useMoneyFlowSeries', () => {
  it('asks for day totals over the range and leaves days the API did not return empty', async () => {
    const { result } = renderHook(() => useMoneyFlowSeries({ start: '2026-11-05', end: '2026-11-07', search: '' }), { wrapper });
    await waitFor(() => expect(result.current.loadState).toBe('ready'));
    expect(api.ledgerGroupTotals).toHaveBeenCalledWith({ date_from: '2026-11-05', date_to: '2026-11-07', levels: 'day' });
    expect(result.current.items.map((item) => [item.key, item.totals?.income ?? null])).toEqual([
      ['2026-11-05', null], ['2026-11-06', 1], ['2026-11-07', null],
    ]);
  });

  it('asks for month totals over a long range, with the search', async () => {
    renderHook(() => useMoneyFlowSeries({ start: '2026-09-15', end: '2026-11-16', search: 'milk' }), { wrapper });
    await waitFor(() => expect(api.ledgerGroupTotals).toHaveBeenCalled());
    expect(api.ledgerGroupTotals).toHaveBeenCalledWith({ date_from: '2026-09-15', date_to: '2026-11-16', search: 'milk', levels: 'month' });
  });

  it('requests nothing while disabled', () => {
    renderHook(() => useMoneyFlowSeries({ start: '2026-11-01', end: '2026-11-16', enabled: false }), { wrapper });
    expect(api.ledgerGroupTotals).not.toHaveBeenCalled();
  });
});
