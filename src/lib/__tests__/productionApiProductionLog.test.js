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

describe('productionApi.listMilkDispositionsWithTotals', () => {
  it('passes limit through and keeps the backend’s totals for every feeding (BR-049)', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { items: [{ id: 31, type: 'CALF_FEED', date: '2026-12-04', liters: 2.5, calf: { id: 9, tag_number: 'CALF-001', name: 'Young One' } }], count: 148, total_liters: 371.5 },
    });

    const result = await productionApi.listMilkDispositionsWithTotals({ limit: 5 });

    expect(get).toHaveBeenCalledWith('/production/milk-dispositions', { params: { limit: 5 } });
    expect(result).toMatchObject({ count: 148, totalLitres: 371.5 });
    expect(result.items).toHaveLength(1);
  });
});
