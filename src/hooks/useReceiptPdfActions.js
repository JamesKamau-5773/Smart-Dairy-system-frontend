import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { financeApi, getApiErrorMessage } from '../lib/backendApi';
import { downloadReceiptPdf, RECEIPT_SENT_AS, shareReceiptPdf } from '../lib/receiptShare';
import { financeCopy } from '../i18n/finance';

// Long enough to read the note on attaching the downloaded PDF.
const ATTACH_NOTE_MS = 6000;

/**
 * Download and Share for the open receipt. Both hand over the PDF the backend issued, fetched once
 * per receipt; one action runs at a time.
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
  const pdf = useRef({ id: null, blob: null });

  const loadPdf = async () => {
    if (pdf.current.id !== receipt.id) {
      pdf.current = { id: receipt.id, blob: await financeApi.downloadReceiptPdf(receipt.id) };
    }
    return pdf.current.blob;
  };

  const run = async (action, work) => {
    if (!receipt || busy.current) return;
    busy.current = true;
    setPending(action);
    try {
      await work(await loadPdf());
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      busy.current = false;
      setPending(null);
    }
  };

  const download = () => run('download', (blob) => downloadReceiptPdf(receipt, blob));

  const share = () => run('share', async (blob) => {
    try {
      const sentAs = await shareReceiptPdf(receipt, blob);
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
