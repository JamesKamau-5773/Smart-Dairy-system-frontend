import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../apiClient';
import { productionApi } from '../backendApi';

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('productionApi.listDailyYield', () => {
  it('asks every page for the slim entry (BR-048)', async () => {
    const get = vi.spyOn(apiClient, 'get').mockImplementation((url, { params }) => Promise.resolve({
      data: { items: [{ key: `p${params.page}` }], meta: { pages: 2, total: 2, farm_today: '2026-12-04' } },
    }));

    const result = await productionApi.listDailyYield({ date_from: '2026-12-01', date_to: '2026-12-04' });

    expect(get.mock.calls.map(([url, { params }]) => [url, params])).toEqual([1, 2].map((page) => [
      '/production/yield/daily',
      { date_from: '2026-12-01', date_to: '2026-12-04', view: 'slim', page, per_page: 100 },
    ]));
    expect(result).toEqual({ items: [{ key: 'p1' }, { key: 'p2' }], farmToday: '2026-12-04', total: 2 });
  });
});
