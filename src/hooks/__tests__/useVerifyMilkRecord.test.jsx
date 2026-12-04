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
// Another cow the same day, and Joyce the next day.
const DAY2 = '2026-11-16';
const sofiaDay = () => ({ key: `${DAY}|Sofia`, day: DAY, cow_id: 'Sofia', sessions: { Morning: null, Evening: { id: 'y2', session: 'Evening', status: 'RECORDED' } }, status: 'RECORDED' });
const nextDay = () => ({ key: `${DAY2}|Joyce`, day: DAY2, cow_id: 'Joyce', sessions: { Morning: { id: 'y3', session: 'Morning', status: 'RECORDED' }, Evening: null }, status: 'RECORDED' });
// The verify answer (BR-047): the record, who verified it and its cow-day's status after it.
const serverRecord = { id: 'y0', session: 'Morning', amount: 6, status: 'VERIFIED', verified_by: 9, verified_by_name: 'Wanjiru Kamau', verified_at: '2026-11-15T05:00:00+00:00', bucket: { day: DAY }, day_status: 'VERIFIED' };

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
  client.setQueryData(yearKey, { items: [cowDay({ Morning: morning() }), sofiaDay(), nextDay()], farmToday: DAY, total: 3 });
  client.setQueryData(searchKey, { items: [cowDay({ Morning: morning() })], farmToday: DAY, total: 1 });
  vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook(() => useVerifyMilkRecord(), { wrapper });
};
const cachedMorning = (key = yearKey) => client.getQueryData(key).items[0].sessions.Morning;
const cachedDay = (key = yearKey) => client.getQueryData(key).items[0];
// How many times the status counts were asked for again.
const countsReads = () => client.invalidateQueries.mock.calls
  .filter(([filters]) => JSON.stringify(filters.queryKey) === JSON.stringify(QUERY_KEYS.YIELD_TOTALS('t1', 'f1'))).length;

beforeEach(() => {
  vi.clearAllMocks();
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

  it('takes the server’s record into the session and its day_status into the cow-day, reading no list', async () => {
    api.verifyYield.mockResolvedValue({ ...serverRecord, day_status: 'FLAGGED' });
    const { result } = setup();

    act(() => result.current.verify({ id: 'y0' }));

    await waitFor(() => expect(cachedDay().status).toBe('FLAGGED'));
    expect(cachedMorning()).toMatchObject({ status: 'VERIFIED', verified_by_name: 'Wanjiru Kamau', verified_at: '2026-11-15T05:00:00+00:00', record_count: 2 });
    // The cow-day's status goes on the cow-day, not into the session.
    expect(cachedMorning()).not.toHaveProperty('day_status');
    expect(cachedDay(searchKey).status).toBe('FLAGGED');
    // Other cow-days keep theirs.
    expect(client.getQueryData(yearKey).items.slice(1).map((item) => item.status)).toEqual(['RECORDED', 'RECORDED']);
    await waitFor(() => expect(countsReads()).toBe(1));
    expect(api.listDailyYield).not.toHaveBeenCalled();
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
    expect(countsReads()).toBe(0);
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
    expect(cachedDay().status).toBe('RECORDED');
    expect(countsReads()).toBe(0);
    expect(toast.error).not.toHaveBeenCalled();
  });

  describe('verifies that overlap', () => {
    const answers = {};
    beforeEach(() => {
      api.verifyYield.mockImplementation((id) => new Promise((resolve, reject) => { answers[id] = { resolve, reject }; }));
    });
    const answer = async (id, record) => { await act(async () => { answers[id].resolve(record); }); };
    const refuse = async (id) => {
      await act(async () => { answers[id].reject(Object.assign(new Error('no'), { response: { status: 409, data: {} } })); });
    };
    const verifyBoth = async (result, second = 'y2') => {
      act(() => {
        result.current.verify({ id: 'y0' });
        result.current.verify({ id: second });
      });
      await waitFor(() => expect(api.verifyYield).toHaveBeenCalledTimes(2));
    };

    it('share one counts read, after the last is answered; each is done once its own answer is in', async () => {
      const { result } = setup();
      await verifyBoth(result);

      await answer('y0', serverRecord);
      await waitFor(() => expect(result.current.isVerifying('y0')).toBe(false));
      expect(result.current.isVerifying('y2')).toBe(true);
      expect(countsReads()).toBe(0);

      await answer('y2', { id: 'y2', status: 'VERIFIED', verified_at: '2026-11-15T05:01:00+00:00', bucket: { day: DAY }, day_status: 'VERIFIED' });

      await waitFor(() => expect(countsReads()).toBe(1));
      expect(result.current.isVerifying('y2')).toBe(false);
      expect(client.getQueryData(yearKey).items.map((item) => item.status)).toEqual(['VERIFIED', 'VERIFIED', 'RECORDED']);
      expect(api.listDailyYield).not.toHaveBeenCalled();
    });

    it('still read the counts once when one of them is refused', async () => {
      const { result } = setup();
      await verifyBoth(result);

      await refuse('y2');
      await answer('y0', serverRecord);

      await waitFor(() => expect(countsReads()).toBe(1));
      expect(result.current.isVerifying('y2')).toBe(false);
    });

    it('read nothing when all of them are refused', async () => {
      const { result } = setup();
      await verifyBoth(result);

      await refuse('y0');
      await refuse('y2');

      await waitFor(() => expect(result.current.isVerifying('y2')).toBe(false));
      expect(countsReads()).toBe(0);
    });

    it('on different days, still share one counts read', async () => {
      const { result } = setup();
      await verifyBoth(result, 'y3');

      await answer('y0', serverRecord);
      await answer('y3', { id: 'y3', status: 'VERIFIED', bucket: { day: DAY2 }, day_status: 'VERIFIED' });

      await waitFor(() => expect(countsReads()).toBe(1));
      expect(client.getQueryData(yearKey).items[2].status).toBe('VERIFIED');
    });
  });
});
