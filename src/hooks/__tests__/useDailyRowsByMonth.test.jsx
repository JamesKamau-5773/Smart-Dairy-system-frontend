import React from 'react';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openMonths, useDailyRowsByMonth } from '../useDailyRowsByMonth';

void React;
afterEach(cleanup);

const api = vi.hoisted(() => ({ listDailyYield: vi.fn() }));
vi.mock('../useTenant', () => ({ useTenant: () => ({ tenantId: 'tenant-1', farmId: 'farm-1' }) }));
vi.mock('../../lib/backendApi', () => ({ productionApi: { listDailyYield: api.listDailyYield } }));

const range = { from: '2026-01-01', to: '2026-11-16' };
const november = { date_from: '2026-11-01', date_to: '2026-11-16' };
const october = { date_from: '2026-10-01', date_to: '2026-10-31' };
const september = { date_from: '2026-09-01', date_to: '2026-09-30' };
const dailyKey = (params) => ['production-yield-rows', 'tenant-1', 'farm-1', 'daily', params];
const month = (key) => ({ items: [{ key }], farmToday: '2026-11-16', total: 1 });

const setup = (queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })) => {
  const wrapper = ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  return renderHook(() => useDailyRowsByMonth({ params: {}, range }), { wrapper });
};

beforeEach(() => {
  vi.clearAllMocks();
  api.listDailyYield.mockImplementation((params) => Promise.resolve(month(params.date_from)));
});

describe('openMonths', () => {
  it('counts a month as shown only when it and its year are open', () => {
    expect(openMonths(new Set(['2026', '2026-11', '2026-11-15', '2025-12']))).toEqual(['2026-11']);
  });
});

describe('useDailyRowsByMonth', () => {
  it('reads only the range’s newest month on open', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.loadState).toBe('ready'));
    expect(api.listDailyYield.mock.calls).toEqual([[november]]);
    expect(result.current.data).toEqual([{ key: '2026-11-01' }]);
  });

  it('reads an older month once when a list opens it, keeps it when closed, and adds its rows after the newest', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.loadState).toBe('ready'));

    act(() => result.current.showGroups('table', new Set(['2026', '2026-11', '2026-10'])));
    expect(result.current.monthStates.get('2026-10')).toMatchObject({ loadState: 'loading' });
    await waitFor(() => expect(result.current.data).toEqual([{ key: '2026-11-01' }, { key: '2026-10-01' }]));
    expect(result.current.monthStates.size).toBe(0);

    // The cards list (hidden) reports its own open groups; closing and opening reads nothing.
    act(() => result.current.showGroups('cards', new Set(['2026', '2026-11'])));
    act(() => result.current.showGroups('table', new Set(['2026', '2026-11'])));
    act(() => result.current.showGroups('table', new Set(['2026', '2026-11', '2026-10'])));
    expect(api.listDailyYield.mock.calls).toEqual([[november], [october]]);
    expect(result.current.data).toHaveLength(2);
  });

  it('says which older month failed, with its own retry', async () => {
    api.listDailyYield.mockImplementation((params) => (params.date_from === '2026-10-01'
      ? Promise.reject(new Error('boom'))
      : Promise.resolve(month(params.date_from))));
    const { result } = setup();
    act(() => result.current.showGroups('table', new Set(['2026', '2026-11', '2026-10'])));
    await waitFor(() => expect(result.current.monthStates.get('2026-10')?.loadState).toBe('error'));
    expect(result.current.loadState).toBe('ready');

    api.listDailyYield.mockImplementation((params) => Promise.resolve(month(params.date_from)));
    await act(async () => { await result.current.monthStates.get('2026-10').onRetry(); });
    await waitFor(() => expect(result.current.monthStates.size).toBe(0));
  });

  it('offline: shows the months saved on this phone, and says a month never read is not saved yet', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(dailyKey(november), month('2026-11-01'));
    queryClient.setQueryData(dailyKey(october), month('2026-10-01'));
    onlineManager.setOnline(false);
    try {
      const { result } = setup(queryClient);
      act(() => result.current.showGroups('table', new Set(['2026', '2026-11', '2026-10', '2026-09'])));
      await waitFor(() => expect(result.current.monthStates.get('2026-09')?.loadState).toBe('offline'));
      expect(result.current.loadState).toBe('ready');
      expect(result.current.data).toEqual([{ key: '2026-11-01' }, { key: '2026-10-01' }]);
      expect(result.current.monthStates.has('2026-10')).toBe(false);
      expect(api.listDailyYield).not.toHaveBeenCalledWith(september);
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('reads each opened month again with new filters, and drops the ones no longer open', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
    const { result, rerender } = renderHook(({ params }) => useDailyRowsByMonth({ params, range }), { wrapper, initialProps: { params: {} } });
    act(() => result.current.showGroups('table', new Set(['2026', '2026-11', '2026-10'])));
    act(() => result.current.showGroups('table', new Set(['2026', '2026-11', '2026-09'])));
    await waitFor(() => expect(api.listDailyYield).toHaveBeenCalledTimes(3));

    api.listDailyYield.mockClear();
    rerender({ params: { session: 'Morning' } });
    await waitFor(() => expect(api.listDailyYield).toHaveBeenCalledTimes(2));
    expect(api.listDailyYield.mock.calls).toEqual(expect.arrayContaining([[{ session: 'Morning', ...november }], [{ session: 'Morning', ...september }]]));
  });
});
