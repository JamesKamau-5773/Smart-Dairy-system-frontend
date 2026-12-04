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
}));

vi.mock('../../lib/backendApi', () => ({
  financeApi: { downloadReceiptPdf: mocks.downloadReceiptPdf },
  getApiErrorMessage: () => 'Network error',
}));

vi.mock('../../lib/download', async (importOriginal) => ({
  ...(await importOriginal()),
  downloadBlob: mocks.downloadBlob,
}));

vi.mock('react-hot-toast', () => ({
  default: Object.assign(mocks.toast, { success: mocks.toastSuccess, error: mocks.toastError }),
}));

const receipt = { id: 9, receipt_number: 'RCPT-2026-000101' };
const pdf = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
const copy = financeCopy.receipt;
const stubNavigator = (props) => vi.stubGlobal('navigator', { ...props });

describe('useReceiptPdfActions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.downloadReceiptPdf.mockResolvedValue(pdf);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('Download saves the backend PDF under the receipt number', async () => {
    const { result } = renderHook(() => useReceiptPdfActions(receipt));
    await act(() => result.current.download());

    expect(mocks.downloadReceiptPdf).toHaveBeenCalledWith(9);
    expect(mocks.downloadBlob).toHaveBeenCalledWith(pdf, 'RCPT-2026-000101.pdf');
  });

  it('Share hands the backend PDF to the share sheet where the device can share files', async () => {
    const share = vi.fn().mockResolvedValue();
    stubNavigator({ share, canShare: () => true });
    const { result } = renderHook(() => useReceiptPdfActions(receipt));
    await act(() => result.current.share());

    expect(share.mock.calls[0][0].files[0].name).toBe('RCPT-2026-000101.pdf');
    expect(mocks.downloadBlob).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).toHaveBeenCalledWith(copy.shared);
  });

  it('Share downloads the PDF with a note to attach it where files cannot be shared', async () => {
    stubNavigator({});
    const { result } = renderHook(() => useReceiptPdfActions(receipt));
    await act(() => result.current.share());

    expect(mocks.downloadBlob).toHaveBeenCalledWith(pdf, 'RCPT-2026-000101.pdf');
    expect(mocks.toastSuccess).toHaveBeenCalledWith(copy.downloadedToAttach, expect.any(Object));
  });

  it('fetches the PDF once for Download then Share, so a second tap goes straight to the share sheet', async () => {
    const tooLate = Object.assign(new Error('late'), { name: 'NotAllowedError' });
    const share = vi.fn().mockRejectedValueOnce(tooLate).mockResolvedValueOnce();
    stubNavigator({ share, canShare: () => true });
    const { result } = renderHook(() => useReceiptPdfActions(receipt));

    await act(() => result.current.share());
    expect(mocks.toast).toHaveBeenCalledWith(copy.shareTapAgain);
    await act(() => result.current.share());
    await act(() => result.current.download());

    expect(share).toHaveBeenCalledTimes(2);
    expect(mocks.downloadReceiptPdf).toHaveBeenCalledTimes(1);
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
