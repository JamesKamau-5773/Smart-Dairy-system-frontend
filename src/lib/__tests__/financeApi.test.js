import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiClientMock = vi.hoisted(() => ({
  get: vi.fn(),
  request: vi.fn(),
}));

vi.mock('../apiClient', () => ({
  default: apiClientMock,
  resolveBackendAssetUrl: vi.fn(),
}));

import { financeApi, getApiErrorMessage, medicalApi } from '../backendApi';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('financeApi.listLedgerEntries', () => {
  it('combines every ledger page and preserves the backend summary', async () => {
    const summary = { total_income: 21280, total_costs: 21755, total_profit: -475 };
    const pageItems = [
      Array.from({ length: 100 }, (_, index) => ({ id: index + 1 })),
      Array.from({ length: 50 }, (_, index) => ({ id: index + 101 })),
      Array.from({ length: 9 }, (_, index) => ({ id: index + 151 })),
    ];
    pageItems.forEach((items, index) => {
      apiClientMock.get.mockResolvedValueOnce({
        data: {
          items,
          meta: { page: index + 1, pages: 3, per_page: 100, total: 159 },
          summary,
        },
      });
    });

    const result = await financeApi.listLedgerEntries({ farm_id: 'farm_1' });

    expect(apiClientMock.get).toHaveBeenCalledTimes(3);
    expect(apiClientMock.get).toHaveBeenNthCalledWith(1, '/finance/ledger', {
      params: { farm_id: 'farm_1', page: 1, per_page: 100 },
    });
    expect(result.items).toHaveLength(159);
    expect(result.meta).toMatchObject({ page: 1, pages: 1, per_page: 159, total: 159 });
    expect(result.summary).toBe(summary);
  });
});

describe('getApiErrorMessage', () => {
  const failed = (status, data, headers = {}) => ({ response: { status, data, headers } });

  it('shows the backend’s sentence for a validation error (B2 texts)', () => {
    expect(getApiErrorMessage(failed(400, { code: 'VALIDATION_ERROR', error: 'agreed_rate_per_liter must be a positive number.' })))
      .toBe('agreed_rate_per_liter must be a positive number.');
  });

  it('shows every 500 as one message with the request reference, never the screen’s fallback', () => {
    const error = failed(500, { code: 'INTERNAL_ERROR', error: 'An unexpected internal server error occurred.' }, { 'x-request-id': 'req-41' });
    expect(getApiErrorMessage(error, 'Could not save this mix.')).toBe('Something went wrong on our side. Please try again. Reference: req-41');
    expect(getApiErrorMessage(failed(500, { code: 'INTERNAL_ERROR' }))).toBe('Something went wrong on our side. Please try again.');
  });

  it('says how long to wait on a 429, from Retry-After', () => {
    expect(getApiErrorMessage(failed(429, { code: 'RATE_LIMITED' }, { 'retry-after': '180' }))).toBe('Too many attempts. Try again in 3 minutes.');
    expect(getApiErrorMessage(failed(429, { code: 'RATE_LIMITED' }))).toBe('Too many attempts were made. Wait a moment, then try again.');
  });

  it('reads codes the backend gives words of their own, and keeps the screen’s words for status-only 5xx', () => {
    expect(getApiErrorMessage(failed(503, { code: 'STORAGE_NOT_CONFIGURED' }), 'x')).toMatch(/uploads aren’t set up/);
    expect(getApiErrorMessage(failed(503, { code: 'SERVICE_UNAVAILABLE' }), 'Couldn’t save.')).toBe('Couldn’t save.');
    expect(getApiErrorMessage(failed(404, { code: 'FILE_NOT_AVAILABLE', error: 'Resource not found.' }))).toBe('This file isn’t available.');
  });
});

describe('medicalApi mutation responses', () => {
  it('does not fabricate a created record when the backend returns no record body', async () => {
    apiClientMock.request.mockResolvedValue({ data: null });

    await expect(medicalApi.createRecord({ cow: 5, diagnosis: 'Mastitis' })).resolves.toBeNull();
  });

  it('does not fabricate an updated record when the backend returns no record body', async () => {
    apiClientMock.request.mockResolvedValue({ data: null });

    await expect(medicalApi.updateRecord(12, { cow: 5, diagnosis: 'Mastitis' })).resolves.toBeNull();
  });

  it('does not fabricate a completed record when the follow-up endpoint returns no record body', async () => {
    apiClientMock.request
      .mockResolvedValueOnce({ data: null })
      .mockResolvedValueOnce({ data: null });

    await expect(medicalApi.updateRecord(12, { status: 'Closed' })).resolves.toBeNull();
  });

  it('does not fabricate follow-up records when schedule or complete returns no body', async () => {
    apiClientMock.request.mockResolvedValue({ data: null });

    await expect(medicalApi.scheduleFollowUp(12, { follow_up_date: '2026-10-10' })).resolves.toBeNull();
    await expect(medicalApi.completeFollowUp(12)).resolves.toBeNull();
  });
});

describe('financeApi.downloadReceiptPdf', () => {
  const response = {
    data: new Blob(['%PDF-1.4']),
    headers: { 'content-disposition': "attachment; filename*=UTF-8''Receipt%20RCPT-1%20%E2%80%93%20Kamau%20Farm.pdf" },
  };

  it('asks for the copy in the app language, with no purpose for a download', async () => {
    apiClientMock.get.mockResolvedValueOnce(response);
    const file = await financeApi.downloadReceiptPdf(9);

    expect(apiClientMock.get).toHaveBeenCalledWith('/finance/receipts/9/pdf', { params: { lang: 'en' }, responseType: 'blob' });
    expect(file).toEqual({ blob: response.data, filename: 'Receipt RCPT-1 – Kamau Farm.pdf' });
  });

  it('sends purpose=share for a share', async () => {
    apiClientMock.get.mockResolvedValueOnce(response);
    await financeApi.downloadReceiptPdf(9, { purpose: 'share' });

    expect(apiClientMock.get).toHaveBeenCalledWith('/finance/receipts/9/pdf', { params: { lang: 'en', purpose: 'share' }, responseType: 'blob' });
  });

  it('gives no file name when the header cannot be read', async () => {
    apiClientMock.get.mockResolvedValueOnce({ data: response.data, headers: {} });
    await expect(financeApi.downloadReceiptPdf(9)).resolves.toEqual({ blob: response.data, filename: null });
  });
});
