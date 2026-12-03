import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MilkInventoryReport from '../MilkInventoryReport';

const mocks = vi.hoisted(() => ({ getMilkInventory: vi.fn() }));

vi.mock('@/lib/backendApi', () => ({
  reportsApi: { getMilkInventory: mocks.getMilkInventory },
}));

vi.mock('recharts', () => ({
  LineChart: ({ children }) => <div>{children}</div>,
  Line: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  Legend: () => null,
  ResponsiveContainer: ({ children }) => <div>{children}</div>,
}));

function renderReport() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MilkInventoryReport />
    </QueryClientProvider>,
  );
}

// GET /reports/milk-inventory?group_by=day: groups newest first, grand totals in `summary`.
const report = {
  group_by: 'day',
  groups: [
    { key: '2026-11-30', label: '30 Nov', start_date: '2026-11-30', end_date: '2026-11-30', total_produced: 10, total_sold: 4, total_unsold: 6 },
    { key: '2026-11-29', label: '29 Nov', start_date: '2026-11-29', end_date: '2026-11-29', total_produced: 20, total_sold: null, total_unsold: 15 },
  ],
  // Deliberately not the sum of the groups: the page must show the backend's totals.
  summary: { start_date: '2026-11-03', end_date: '2026-11-30', total_produced: 99.5, total_sold: 40, total_unsold: 59.5 },
};

describe('MilkInventoryReport reads its totals from the backend', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getMilkInventory.mockResolvedValue(report);
  });

  afterEach(() => cleanup());

  it('asks for day groups', async () => {
    renderReport();
    await screen.findByRole('table');
    expect(mocks.getMilkInventory).toHaveBeenCalledWith(expect.any(String), expect.any(String), 'day');
  });

  it('shows each group and the grand totals as sent, adding nothing up', async () => {
    renderReport();
    const table = await screen.findByRole('table');
    await within(table).findByText('10.0');

    const rows = within(table).getAllByRole('row');
    // Header, two groups (newest first), then the range total.
    expect(rows).toHaveLength(4);
    expect(within(rows[1]).getByText('10.0')).toBeTruthy();
    expect(within(rows[2]).getByText('20.0')).toBeTruthy();
    // A figure the backend did not send stays unknown.
    expect(within(rows[2]).getByText('—')).toBeTruthy();

    const totalRow = rows[3];
    expect(within(totalRow).getByText('Total for the range')).toBeTruthy();
    expect(within(totalRow).getByText('99.5')).toBeTruthy();
    expect(within(totalRow).getByText('40.0')).toBeTruthy();
    expect(within(totalRow).getByText('59.5')).toBeTruthy();
    // The local sum of the groups (30.0 produced) appears nowhere.
    expect(screen.queryByText('30.0')).toBeNull();
    expect(screen.queryByText(/L produced \//)).toBeNull();
  });

  it('shows no totals row and the empty message when there are no groups', async () => {
    mocks.getMilkInventory.mockResolvedValue({ ...report, groups: [] });
    renderReport();

    expect((await screen.findAllByText('No data available for the selected date range.')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Total for the range')).toBeNull();
  });
});
