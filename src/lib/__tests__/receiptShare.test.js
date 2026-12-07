import { afterEach, describe, expect, it, vi } from 'vitest';
import { RECEIPT_SENT_AS, receiptFileName, shareReceiptPdf } from '../receiptShare';

const mocks = vi.hoisted(() => ({ downloadBlob: vi.fn() }));

vi.mock('../download', async (importOriginal) => ({
  ...(await importOriginal()),
  downloadBlob: mocks.downloadBlob,
}));

describe('sharing a receipt PDF', () => {
  const receipt = { id: 9, receipt_number: 'RCPT-2026-000101' };
  const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
  const backendName = 'Receipt RCPT-2026-000101 – Kamau Farm.pdf';
  const pdf = { blob, filename: backendName };
  const stubNavigator = (props) => vi.stubGlobal('navigator', { ...props });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('names the PDF as the backend did, else after the receipt number', () => {
    expect(receiptFileName(receipt, backendName)).toBe(backendName);
    expect(receiptFileName(receipt, null)).toBe('Receipt RCPT-2026-000101.pdf');
    expect(receiptFileName({}, null)).toBe('Payment receipt.pdf');
  });

  it('hands the PDF to the share sheet under the backend name, with a title and no text', async () => {
    const share = vi.fn().mockResolvedValue();
    stubNavigator({ share, canShare: ({ files }) => files?.length === 1 });

    await expect(shareReceiptPdf(receipt, pdf)).resolves.toBe(RECEIPT_SENT_AS.SHARED);
    const [{ files, title, text }] = share.mock.calls[0];
    expect(files[0].name).toBe(backendName);
    expect(files[0].type).toBe('application/pdf');
    expect(title).toBe('Receipt RCPT-2026-000101');
    expect(text).toBeUndefined();
    expect(mocks.downloadBlob).not.toHaveBeenCalled();
  });

  it('falls back to "Receipt <no>.pdf" when the backend name could not be read', async () => {
    const share = vi.fn().mockResolvedValue();
    stubNavigator({ share, canShare: () => true });

    await shareReceiptPdf(receipt, { blob, filename: null });
    expect(share.mock.calls[0][0].files[0].name).toBe('Receipt RCPT-2026-000101.pdf');
  });

  it.each([
    ['cannot share files', () => ({ share: vi.fn(), canShare: () => false })],
    ['has no share sheet', () => ({})],
    ['throws when asked', () => ({ share: vi.fn(), canShare: () => { throw new TypeError('bad files'); } })],
  ])('downloads the PDF where the device %s, and never shares text', async (_case, props) => {
    const nav = props();
    stubNavigator(nav);

    await expect(shareReceiptPdf(receipt, pdf)).resolves.toBe(RECEIPT_SENT_AS.DOWNLOADED);
    expect(mocks.downloadBlob).toHaveBeenCalledWith(blob, backendName);
    expect(nav.share ?? vi.fn()).not.toHaveBeenCalled();
  });

  it('passes the share sheet being closed back to the caller', async () => {
    const closed = Object.assign(new Error('closed'), { name: 'AbortError' });
    stubNavigator({ share: vi.fn().mockRejectedValue(closed), canShare: () => true });
    await expect(shareReceiptPdf(receipt, pdf)).rejects.toBe(closed);
    expect(mocks.downloadBlob).not.toHaveBeenCalled();
  });
});
