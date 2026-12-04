import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiClientMock = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));

vi.mock('../apiClient', () => ({
  default: apiClientMock,
  resolveBackendAssetUrl: vi.fn(),
}));

import { breedingApi, normalizeBreedingLogsPage } from '../backendApi';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('breedingApi.updateLog', () => {
  it('updates an existing breeding log through the verified PUT route', async () => {
    const payload = { cow_id: 46, insemination_date: '2026-09-15' };
    const record = { id: 9, ...payload, status: 'Pending' };
    apiClientMock.put.mockResolvedValue({ data: record });

    await expect(breedingApi.updateLog(9, payload)).resolves.toEqual(record);
    expect(apiClientMock.put).toHaveBeenCalledWith('/operations/breeding-logs/9', payload);
  });
});
describe('breedingApi.listLogs', () => {
  it('returns the records with the backend’s whole-herd due counts', async () => {
    const summary = { pregnancy_check_due_count: 4, return_to_heat_check_due_count: 2 };
    apiClientMock.get.mockResolvedValue({ data: { items: [{ id: 1 }], meta: { page: 1 }, summary } });

    await expect(breedingApi.listLogs()).resolves.toEqual({ items: [{ id: 1 }], summary });
    expect(apiClientMock.get).toHaveBeenCalledWith('/operations/breeding-logs');
  });

  it('gives a null summary when the backend sends none', async () => {
    apiClientMock.get.mockResolvedValue({ data: { items: [] } });

    await expect(breedingApi.listLogs()).resolves.toEqual({ items: [], summary: null });
  });
});

describe('normalizeBreedingLogsPage', () => {
  const summary = { pregnancy_check_due_count: 4, return_to_heat_check_due_count: 2 };

  it('reads a bare array (an older version’s offline cache) with no summary', () => {
    expect(normalizeBreedingLogsPage([{ id: 1 }])).toEqual({ items: [{ id: 1 }], summary: null });
  });

  it('keeps a list already in the { items, summary } shape', () => {
    const page = { items: [{ id: 1 }], summary };
    expect(normalizeBreedingLogsPage(page)).toEqual(page);
    expect(normalizeBreedingLogsPage({ items: [], summary: null })).toEqual({ items: [], summary: null });
  });

  it('reads the backend’s { items, meta, summary } response', () => {
    expect(normalizeBreedingLogsPage({ items: [{ id: 1 }], meta: { page: 1 }, summary })).toEqual({ items: [{ id: 1 }], summary });
  });

  it('listLogs reads a bare-array response the same way', async () => {
    apiClientMock.get.mockResolvedValue({ data: [{ id: 3 }] });
    await expect(breedingApi.listLogs()).resolves.toEqual({ items: [{ id: 3 }], summary: null });
  });
});
