import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useVerifyMilkRecord } from '../useVerifyMilkRecord';
import { QUERY_KEYS } from '../../providers/QueryProvider';

void React;

const api = vi.hoisted(() => ({ verifyYield: vi.fn(), listDailyYield: vi.fn() }));
const toast = vi.hoisted(() => Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }));
vi.mock('react-hot-toast', () => ({ default: toast }));
vi.mock('../useTenant', () => ({ useTenant: () => ({ tenantId: 't1', farmId: 'f1' }) }));
vi.mock('../../lib/telemetry', () => ({ reportError: vi.fn() }));
vi.mock('../../lib/backendApi', async (importOriginal) => ({
  ...(await importOriginal()),
  productionApi: { verifyYield: api.verifyYield, listDailyYield: api.listDailyYield },
}));

const DAY = '2026-11-15';
const morning = (extra = {}) => ({ id: 'y0', session: 'Morning', amount: 6, status: 'RECORDED', verified_by: null, verified_at: null, record_count: 2, ...extra });
const cowDay = (sessions, extra = {}) => ({ key: `${DAY}|Joyce`, day: DAY, cow_id: 'Joyce', sessions: { Morning: null, Evening: null, ...sessions }, status: 'RECORDED', ...extra });
const serverRecord = { id: 'y0', session: 'Morning', amount: 6, status: 'VERIFIED', verified_by: 9, verified_at: '2026-11-15T05:00:00+00:00', bucket: { day: DAY } };

const yearKey = [...QUERY_KEYS.YIELD_DAILY('t1', 'f1'), { date_from: '2026-01-01', date_to: '2026-11-16' }];
const searchKey = [...QUERY_KEYS.YIELD_DAILY('t1', 'f1'), { date_from: '2026-01-01', date_to: '2026-11-16', search: 'Jo' }];

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};

let client;
const setup = () => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { networkMode: 'always' } } });
  client.setQueryData(yearKey, { items: [cowDay({ Morning: morning() })], farmToday: DAY, total: 1 });
  client.setQueryData(searchKey, { items: [cowDay({ Morning: morning() })], farmToday: DAY, total: 1 });
  const wrapper = ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook(() => useVerifyMilkRecord(), { wrapper });
};
const cachedMorning = (key = yearKey) => client.getQueryData(key).items[0].sessions.Morning;
const cachedDay = (key = yearKey) => client.getQueryData(key).items[0];

beforeEach(() => {
  vi.clearAllMocks();
  api.listDailyYield.mockResolvedValue({ items: [cowDay({ Morning: { ...serverRecord, record_count: 2 } }, { status: 'VERIFIED' })], farmToday: DAY, total: 1 });
});

describe('useVerifyMilkRecord', () => {
  it('shows the session Verified at once in every cached list, leaving the day’s status and the verifier to the server', async () => {
    const verify = deferred();
    api.verifyYield.mockReturnValue(verify.promise);
    const { result } = setup();

    act(() => result.current.verify({ id: 'y0' }));

    await waitFor(() => expect(cachedMorning().status).toBe('VERIFIED'));
    expect(cachedMorning(searchKey).status).toBe('VERIFIED');
    // Nothing invented: who and when stay empty until the server says; the day keeps its status.
    expect(cachedMorning()).toMatchObject({ verified_by: null, verified_at: null });
    expect(cachedDay().status).toBe('RECORDED');
    expect(result.current.isVerifying('y0')).toBe(true);

    await act(async () => { verify.resolve(serverRecord); });
    await waitFor(() => expect(result.current.isVerifying('y0')).toBe(false));
  });

  it('replaces the session with the server’s record, then the day with the server’s cow-day', async () => {
    api.verifyYield.mockResolvedValue(serverRecord);
    const { result } = setup();

    act(() => result.current.verify({ id: 'y0' }));

    await waitFor(() => expect(cachedDay().status).toBe('VERIFIED'));
    expect(cachedMorning()).toMatchObject({ verified_by: 9, verified_at: '2026-11-15T05:00:00+00:00', record_count: 2 });
    expect(cachedDay(searchKey).status).toBe('VERIFIED');
    // Only the verified record's day is read again.
    expect(api.listDailyYield).toHaveBeenCalledTimes(1);
    expect(api.listDailyYield).toHaveBeenCalledWith({ date_from: DAY, date_to: DAY });
  });

  it('sends one request for two quick clicks on the same record', async () => {
    const verify = deferred();
    api.verifyYield.mockReturnValue(verify.promise);
    const { result } = setup();

    act(() => {
      result.current.verify({ id: 'y0' });
      result.current.verify({ id: 'y0' });
    });
    await waitFor(() => expect(result.current.isVerifying('y0')).toBe(true));
    act(() => result.current.verify({ id: 'y0' }));

    expect(api.verifyYield).toHaveBeenCalledTimes(1);
    await act(async () => { verify.resolve(serverRecord); });
  });

  it('puts the session back and shows the usual error when the server refuses', async () => {
    api.verifyYield.mockRejectedValue(Object.assign(new Error('boom'), { response: { status: 409, data: {} } }));
    const { result } = setup();

    act(() => result.current.verify({ id: 'y0' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Couldn’t verify this milk record. Try again.'));
    expect(cachedMorning()).toEqual(morning());
    expect(cachedMorning(searchKey)).toEqual(morning());
    expect(api.listDailyYield).not.toHaveBeenCalled();
    expect(result.current.isVerifying('y0')).toBe(false);
  });

  it.each([
    [402, 'SUBSCRIPTION_READ_ONLY', 'This wasn’t saved. Your farm’s subscription has ended'],
    [403, 'SUBSCRIPTION_NOT_STARTED', 'This wasn’t saved. Your farm starts when the owner verifies'],
  ])('on a %i %s, puts the session back with the central plan message', async (status, code, message) => {
    api.verifyYield.mockRejectedValue(Object.assign(new Error('refused'), { response: { status, data: { code, error: 'raw' } } }));
    const { result } = setup();

    act(() => result.current.verify({ id: 'y0' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringContaining(message)));
    expect(cachedMorning().status).toBe('RECORDED');
  });

  it('keeps Verified while saved on this phone to send later, with the usual message and no refresh', async () => {
    api.verifyYield.mockResolvedValue({ queued: true, offline: true, queue_id: 'q1' });
    const { result } = setup();

    act(() => result.current.verify({ id: 'y0' }));

    await waitFor(() => expect(toast).toHaveBeenCalledWith('Saved on this phone. It will be sent when you’re back online.'));
    expect(cachedMorning()).toMatchObject({ status: 'VERIFIED', verified_by: null, verified_at: null });
    expect(api.listDailyYield).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
