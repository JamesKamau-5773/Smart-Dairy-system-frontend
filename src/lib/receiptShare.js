import { canShareFiles, downloadBlob } from './download';
import { financeCopy } from '../i18n/finance';

/** How a receipt PDF reached the user: through the share sheet, or saved for them to attach. */
export const RECEIPT_SENT_AS = Object.freeze({ SHARED: 'shared', DOWNLOADED: 'downloaded' });

/**
 * The PDF's file name: the one the backend gave it ("Receipt <no> – <farm>.pdf"), else
 * "Receipt <no>.pdf" when its header can't be read.
 */
export function receiptFileName(receipt, filename) {
  if (filename) return filename;
  const copy = financeCopy.receipt;
  return `${receipt?.receipt_number ? copy.shareTitle(receipt.receipt_number) : copy.title}.pdf`;
}

/**
 * Saves the backend's receipt PDF to the device.
 *
 * @param {object} receipt The receipt from GET /finance/receipts/{id}.
 * @param {{ blob: Blob, filename: string|null }} pdf Its PDF from GET /finance/receipts/{id}/pdf.
 */
export function downloadReceiptPdf(receipt, pdf) {
  downloadBlob(pdf.blob, receiptFileName(receipt, pdf.filename));
}

/**
 * Hands the backend's receipt PDF to the system share sheet (WhatsApp, email) where the device can
 * share files; elsewhere downloads it so the user can attach it. Rejects as navigator.share does
 * (AbortError when the share sheet is closed, NotAllowedError when the tap is too long ago).
 *
 * @param {object} receipt The receipt from GET /finance/receipts/{id}.
 * @param {{ blob: Blob, filename: string|null }} pdf Its PDF from GET /finance/receipts/{id}/pdf.
 * @returns {Promise<'shared'|'downloaded'>} One of RECEIPT_SENT_AS.
 */
export async function shareReceiptPdf(receipt, pdf) {
  const files = [new File([pdf.blob], receiptFileName(receipt, pdf.filename), { type: 'application/pdf' })];
  if (canShareFiles(files)) {
    await navigator.share({ files, title: financeCopy.receipt.shareTitle(receipt.receipt_number) });
    return RECEIPT_SENT_AS.SHARED;
  }
  downloadReceiptPdf(receipt, pdf);
  return RECEIPT_SENT_AS.DOWNLOADED;
}
