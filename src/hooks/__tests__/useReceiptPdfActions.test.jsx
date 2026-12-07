import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useReceiptPdfActions } from '../useReceiptPdfActions';
import { financeCopy } from '../../i18n/finance';

const mocks = vi.hoisted(() => ({
  downloadReceiptPdf: vi.fn(),
  downloadBlob: vi.fn(),
  toast: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  locale: 'en',
}));

vi.mock('../../lib/backendApi', () => ({
  financeApi: { downloadReceiptPdf: mocks.downloadReceiptPdf },
  getApiErrorMessage: () => 'Network error',
}));

vi.mock('../../lib/download', async (importOriginal) => ({
  ...(await importOriginal()),
  downloadBlob: mocks.downloadBlob,
}));

vi.mock('../../i18n/locale', async (importOriginal) => ({
  ...(await importOriginal()),
  getLocale: () => mocks.locale,
}));

vi.mock('react-hot-toast', () => ({
  default: Object.assign(mocks.toast, { success: mocks.toastSuccess, error: mocks.toastError }),
}));

const receipt = { id: 9, receipt_number: 'RCPT-2026-000101', status: 'ISSUED' };
const filename = 'Receipt RCPT-2026-000101 – Kamau Farm.pdf';
const issuedPdf = { blob: new Blob(['%PDF-1.4 issued'], { type: 'application/pdf' }), filename };
const voidedPdf = { blob: new Blob(['%PDF-1.4 the voided copy'], { type: 'application/pdf' }), filename };
const copy = financeCopy.receipt;
const stubNavigator = (props) => vi.stubGlobal('navigator', { ...props });
const sharedFile = (share, call) => share.mock.calls[call][0].files[0];

describe('useReceiptPdfActions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.locale = 'en';
    mocks.downloadReceiptPdf.mockResolvedValue(issuedPdf);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('Download fetches the PDF with no purpose and saves it under the backend name', async () => {
    const { result } = renderHook(() => useReceiptPdfActions(receipt));
    await act(() => result.current.download());

    expect(mocks.downloadReceiptPdf).toHaveBeenCalledWith(9, {});
    expect(mocks.downloadBlob).toHaveBeenCalledWith(issuedPdf.blob, filename);
  });

  it('Share fetches the PDF for sharing and hands it to the share sheet', async () => {
    const share = vi.fn().mockResolvedValue();
    stubNavigator({ share, canShare: () => true });
    const { result } = renderHook(() => useReceiptPdfActions(receipt));
    await act(() => result.current.share());

    expect(mocks.downloadReceiptPdf).toHaveBeenCalledWith(9, { purpose: 'share' });
    expect(sharedFile(share, 0).name).toBe(filename);
    expect(mocks.downloadBlob).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).toHaveBeenCalledWith(copy.shared);
  });

  it('Share downloads the PDF with a note to attach it where files cannot be shared', async () => {
    stubNavigator({});
    const { result } = renderHook(() => useReceiptPdfActions(receipt));
    await act(() => result.current.share());

    expect(mocks.downloadBlob).toHaveBeenCalledWith(issuedPdf.blob, filename);
    expect(mocks.toastSuccess).toHaveBeenCalledWith(copy.downloadedToAttach, expect.any(Object));
  });

  it('keeps the PDF after a refused share, so the next tap goes straight to the share sheet', async () => {
    const tooLate = Object.assign(new Error('late'), { name: 'NotAllowedError' });
    const share = vi.fn().mockRejectedValueOnce(tooLate).mockResolvedValueOnce();
    stubNavigator({ share, canShare: () => true });
    const { result } = renderHook(() => useReceiptPdfActions(receipt));

    await act(() => result.current.share());
    expect(mocks.toast).toHaveBeenCalledWith(copy.shareTapAgain);
    await act(() => result.current.share());

    expect(share).toHaveBeenCalledTimes(2);
    expect(mocks.downloadReceiptPdf).toHaveBeenCalledTimes(1);
  });

  it('fetches Download and Share apart, so the backend records each for what it was', async () => {
    stubNavigator({ share: vi.fn().mockResolvedValue(), canShare: () => true });
    const { result } = renderHook(() => useReceiptPdfActions(receipt));

    await act(() => result.current.download());
    await act(() => result.current.share());

    expect(mocks.downloadReceiptPdf.mock.calls).toEqual([[9, {}], [9, { purpose: 'share' }]]);
  });

  it('shares the voided copy once the receipt is voided, never the PDF fetched while it was issued', async () => {
    const share = vi.fn().mockResolvedValue();
    stubNavigator({ share, canShare: () => true });
    const { result, rerender } = renderHook(({ value }) => useReceiptPdfActions(value), { initialProps: { value: receipt } });
    await act(() => result.current.share());

    mocks.downloadReceiptPdf.mockResolvedValue(voidedPdf);
    rerender({ value: { ...receipt, status: 'VOIDED' } });
    await act(() => result.current.share());

    expect(mocks.downloadReceiptPdf).toHaveBeenCalledTimes(2);
    expect(sharedFile(share, 1).size).toBe(voidedPdf.blob.size);
    expect(sharedFile(share, 1).size).not.toBe(issuedPdf.blob.size);
  });

  it('fetches the PDF again after the language changes', async () => {
    const { result } = renderHook(() => useReceiptPdfActions(receipt));
    await act(() => result.current.download());
    mocks.locale = 'sw';
    await act(() => result.current.download());

    expect(mocks.downloadReceiptPdf).toHaveBeenCalledTimes(2);
  });

  it('says nothing when the share sheet is closed', async () => {
    const closed = Object.assign(new Error('closed'), { name: 'AbortError' });
    stubNavigator({ share: vi.fn().mockRejectedValue(closed), canShare: () => true });
    const { result } = renderHook(() => useReceiptPdfActions(receipt));
    await act(() => result.current.share());

    expect(mocks.toast).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it('says the receipt could not be shared when the share sheet fails another way', async () => {
    const failed = Object.assign(new Error('bad data'), { name: 'DataError' });
    stubNavigator({ share: vi.fn().mockRejectedValue(failed), canShare: () => true });
    const { result } = renderHook(() => useReceiptPdfActions(receipt));
    await act(() => result.current.share());

    expect(mocks.toastError).toHaveBeenCalledWith(copy.shareFailed);
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });

  it('shows the API error when the PDF cannot be fetched, and shares nothing', async () => {
    mocks.downloadReceiptPdf.mockRejectedValue(new Error('offline'));
    const share = vi.fn();
    stubNavigator({ share, canShare: () => true });
    const { result } = renderHook(() => useReceiptPdfActions(receipt));
    await act(() => result.current.share());

    expect(mocks.toastError).toHaveBeenCalledWith('Network error');
    expect(share).not.toHaveBeenCalled();
    expect(mocks.downloadBlob).not.toHaveBeenCalled();
  });
});
