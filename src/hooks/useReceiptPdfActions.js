import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { financeApi, getApiErrorMessage } from '../lib/backendApi';
import { downloadReceiptPdf, RECEIPT_SENT_AS, shareReceiptPdf } from '../lib/receiptShare';
import { financeCopy } from '../i18n/finance';
import { getLocale } from '../i18n/locale';

// Long enough to read the note on attaching the downloaded PDF.
const ATTACH_NOTE_MS = 6000;

// The backend records a share apart from a download; a download sends no purpose.
const FOR_DOWNLOAD = Object.freeze({});
const FOR_SHARE = Object.freeze({ purpose: 'share' });

// Which copy of the PDF the backend sends: a void, another language or another purpose is a
// different copy, so a PDF fetched for one is never handed over for another.
const copyKey = (receipt, { purpose }) => [receipt.id, receipt.status, getLocale(), purpose ?? 'download'].join('|');

/**
 * Download and Share for the open receipt. Both hand over the PDF the backend issued, fetched once
 * per copy (receipt, status, language, purpose); one action runs at a time.
 *
 * @param {object|null} receipt The receipt from GET /finance/receipts/{id}, or null when none is open.
 * @returns {{ download: () => Promise<void>, share: () => Promise<void>, isDownloading: boolean,
 *   isSharing: boolean }}
 */
export function useReceiptPdfActions(receipt) {
  const copy = financeCopy.receipt;
  const [pending, setPending] = useState(null);
  const busy = useRef(false);
  // Kept for the next tap: a share the phone refused (tap too long ago) goes straight through.
  const pdf = useRef({ key: null, file: null });

  const loadPdf = async (options) => {
    const key = copyKey(receipt, options);
    if (pdf.current.key !== key) {
      pdf.current = { key, file: await financeApi.downloadReceiptPdf(receipt.id, options) };
    }
    return pdf.current.file;
  };

  const run = async (action, options, work) => {
    if (!receipt || busy.current) return;
    busy.current = true;
    setPending(action);
    try {
      await work(await loadPdf(options));
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      busy.current = false;
      setPending(null);
    }
  };

  const download = () => run('download', FOR_DOWNLOAD, (file) => downloadReceiptPdf(receipt, file));

  const share = () => run('share', FOR_SHARE, async (file) => {
    try {
      const sentAs = await shareReceiptPdf(receipt, file);
      if (sentAs === RECEIPT_SENT_AS.DOWNLOADED) toast.success(copy.downloadedToAttach, { duration: ATTACH_NOTE_MS });
      else toast.success(copy.shared);
    } catch (shareError) {
      // A slow PDF download can outlast the tap the phone requires; the PDF is kept for the next tap.
      if (shareError?.name === 'NotAllowedError') toast(copy.shareTapAgain);
      else if (shareError?.name !== 'AbortError') toast.error(copy.shareFailed);
    }
  });

  return { download, share, isDownloading: pending === 'download', isSharing: pending === 'share' };
}
