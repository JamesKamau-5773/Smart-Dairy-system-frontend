import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { REPORT_FILES, REPORT_FORMATS, useReportDownload } from '../useReportDownload';
import { filenameFromContentDisposition } from '../../lib/download';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  downloadBlob: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('../../lib/apiClient', () => ({
  default: { get: mocks.get },
  resolveBackendAssetUrl: vi.fn(),
}));

vi.mock('../../lib/download', async (importOriginal) => ({
  ...(await importOriginal()),
  downloadBlob: mocks.downloadBlob,
}));

vi.mock('react-hot-toast', () => ({
  toast: Object.assign(vi.fn(), { error: mocks.toastError, success: vi.fn() }),
}));

const statementParams = { buyer_id: '12', start_date: '2026-12-01', end_date: '2026-12-02' };
const fileResponse = (headers = {}) => ({ data: new Blob(['file']), headers });

function renderDownload(options = {}) {
  return renderHook(() => useReportDownload({
    path: REPORT_FILES.buyerStatement,
    params: statementParams,
    fileStem: 'statement_buyer_12_2026-12-01_2026-12-02',
    ...options,
  }));
}

describe('useReportDownload', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(REPORT_FORMATS)('asks the backend for the %s file with the dates and buyer', async (format) => {
    mocks.get.mockResolvedValue(fileResponse());
    const { result } = renderDownload();

    await act(() => result.current.download(format));

    expect(mocks.get).toHaveBeenCalledWith('/reports/buyer-statement', {
      params: { ...statementParams, format },
      responseType: 'blob',
    });
  });

  it('asks for the farm performance report at its own address', async () => {
    mocks.get.mockResolvedValue(fileResponse());
    const { result } = renderDownload({
      path: REPORT_FILES.farmPerformance,
      params: { start_date: '2025-12-02', end_date: '2026-12-02' },
    });

    await act(() => result.current.download('pdf'));

    expect(mocks.get).toHaveBeenCalledWith('/reports/farm-performance', {
      params: { start_date: '2025-12-02', end_date: '2026-12-02', format: 'pdf' },
      responseType: 'blob',
    });
  });

  it('saves the file under the name the backend gave in Content-Disposition', async () => {
    mocks.get.mockResolvedValue(fileResponse({
      'content-disposition': 'attachment; filename=statement_wanjiku_2026-12-01_2026-12-02.xlsx',
    }));
    const { result } = renderDownload();

    await act(() => result.current.download('xlsx'));

    expect(mocks.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'statement_wanjiku_2026-12-01_2026-12-02.xlsx');
  });

  it('falls back to the stem and the format when the header can’t be read', async () => {
    mocks.get.mockResolvedValue(fileResponse());
    const { result } = renderDownload();

    await act(() => result.current.download('docx'));

    expect(mocks.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'statement_buyer_12_2026-12-01_2026-12-02.docx');
  });

  it('shows the backend’s message when it refuses the request', async () => {
    mocks.get.mockRejectedValue(Object.assign(new Error('Request failed with status code 400'), {
      response: { status: 400, data: { code: 'VALIDATION_ERROR', error: 'The report covers at most 24 months.' } },
    }));
    const { result } = renderDownload();

    await act(() => result.current.download('pdf'));

    expect(mocks.toastError).toHaveBeenCalledWith('The report covers at most 24 months.');
    expect(mocks.downloadBlob).not.toHaveBeenCalled();
    expect(result.current.pending).toBeNull();
  });

  it('runs one request at a time and says which format is being prepared', async () => {
    let finish;
    mocks.get.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const { result } = renderDownload();

    let first;
    act(() => { first = result.current.download('pdf'); });
    expect(result.current.pending).toBe('pdf');
    await act(() => result.current.download('csv'));
    expect(mocks.get).toHaveBeenCalledTimes(1);

    await act(async () => { finish(fileResponse()); await first; });
    expect(result.current.pending).toBeNull();
  });
});

describe('filenameFromContentDisposition', () => {
  it.each([
    ['attachment; filename=farm_performance_2025-12-02_2026-12-02.pdf', 'farm_performance_2025-12-02_2026-12-02.pdf'],
    ['attachment; filename="statement a.csv"', 'statement a.csv'],
    ["attachment; filename=statement.csv; filename*=UTF-8''statement_wanj%C4%A9ku.csv", 'statement_wanjĩku.csv'],
    ['attachment', null],
    [undefined, null],
  ])('%s → %s', (header, expected) => {
    expect(filenameFromContentDisposition(header)).toBe(expected);
  });
});
