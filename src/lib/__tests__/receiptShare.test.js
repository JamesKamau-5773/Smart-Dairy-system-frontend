import { afterEach, describe, expect, it, vi } from 'vitest';
import { RECEIPT_SENT_AS, receiptFileName, shareReceiptPdf } from '../receiptShare';

const mocks = vi.hoisted(() => ({ downloadBlob: vi.fn() }));

vi.mock('../download', async (importOriginal) => ({
  ...(await importOriginal()),
  downloadBlob: mocks.downloadBlob,
}));

describe('sharing a receipt PDF', () => {
  const receipt = { id: 9, receipt_number: 'RCPT-2026-000101' };
  const pdf = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
  const stubNavigator = (props) => vi.stubGlobal('navigator', { ...props });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('names the PDF after the receipt number the backend issued', () => {
    expect(receiptFileName(receipt)).toBe('RCPT-2026-000101.pdf');
    expect(receiptFileName({})).toBe('receipt.pdf');
  });

  it('hands the PDF to the share sheet where the device can share files', async () => {
    const share = vi.fn().mockResolvedValue();
    stubNavigator({ share, canShare: ({ files }) => files?.length === 1 });

    await expect(shareReceiptPdf(receipt, pdf)).resolves.toBe(RECEIPT_SENT_AS.SHARED);
    const [{ files, title, text }] = share.mock.calls[0];
    expect(files[0].name).toBe('RCPT-2026-000101.pdf');
    expect(files[0].type).toBe('application/pdf');
    expect(title).toContain('RCPT-2026-000101');
    expect(text).toBeUndefined();
    expect(mocks.downloadBlob).not.toHaveBeenCalled();
  });

  it.each([
    ['cannot share files', () => ({ share: vi.fn(), canShare: () => false })],
    ['has no share sheet', () => ({})],
  ])('downloads the PDF where the device %s, and never shares text', async (_case, props) => {
    const nav = props();
    stubNavigator(nav);

    await expect(shareReceiptPdf(receipt, pdf)).resolves.toBe(RECEIPT_SENT_AS.DOWNLOADED);
    expect(mocks.downloadBlob).toHaveBeenCalledWith(pdf, 'RCPT-2026-000101.pdf');
    expect(nav.share ?? vi.fn()).not.toHaveBeenCalled();
  });

  it('passes the share sheet being closed back to the caller', async () => {
    const closed = Object.assign(new Error('closed'), { name: 'AbortError' });
    stubNavigator({ share: vi.fn().mockRejectedValue(closed), canShare: () => true });
    await expect(shareReceiptPdf(receipt, pdf)).rejects.toBe(closed);
    expect(mocks.downloadBlob).not.toHaveBeenCalled();
  });
});
