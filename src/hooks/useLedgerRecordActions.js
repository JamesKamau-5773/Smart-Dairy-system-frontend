import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { financeApi, getApiErrorMessage } from '../lib/backendApi';
import { offlineFailureMessage } from '../lib/offlinePolicy';
import { correctionKind } from '../lib/ledgerCorrection';
import { readAttachments } from '../lib/receiptAttachments';
import { CAPABILITY } from '../lib/capabilities';
import { useCan } from './useCan';
import { useInvalidateLedger } from './usePeriodTotals';
import { financeCopy } from '../i18n/finance';

/**
 * What can be done to one ledger record (correct it, view its receipt, add photos), and the
 * state of the dialogs that do it. The page renders the dialogs; the table gets `menuItemsFor`
 * and `openReceipt`. Downloading and sharing the open receipt is `useReceiptPdfActions`.
 */
export function useLedgerRecordActions() {
  const copy = financeCopy.ledger;
  const can = useCan();
  const invalidateLedger = useInvalidateLedger();
  const [receipt, setReceipt] = useState(null);
  const [toCorrect, setToCorrect] = useState(null);
  const [photosFor, setPhotosFor] = useState(null);
  // What the backend lets this account do with an entry (/me `capabilities`).
  const canCorrect = can(CAPABILITY.LEDGER_CORRECT);
  const canUploadReceipts = can(CAPABILITY.LEDGER_RECEIPT_PHOTO_ADD);
  const correctableAs = (tx) => (canCorrect ? correctionKind(tx) : null);

  const correction = useMutation({
    mutationFn: ({ transactionId, payload }) => financeApi.correctTransaction(transactionId, payload),
    onSuccess: (result, { kind }) => {
      invalidateLedger();
      setToCorrect(null);
      toast.success(kind === 'income' ? copy.incomeCorrected : copy.expenseCorrected);
    },
    // Shown inside the form, which stays open so the owner can adjust and retry.
  });
  const correctionError = correction.isError
    ? (offlineFailureMessage(correction.error, copy.nothingChanged) || getApiErrorMessage(correction.error, copy.nothingChangedRetry))
    : null;
  const openCorrection = (tx) => {
    correction.reset();
    setToCorrect(tx);
  };

  const openReceipt = async (tx) => {
    if (!tx.receipt_available || !tx.receipt?.id) return;
    try {
      setReceipt(await financeApi.getReceipt(tx.receipt.id));
    } catch (receiptError) {
      toast.error(getApiErrorMessage(receiptError));
    }
  };

  // "View receipt" has its own column, so the menu holds photos and corrections.
  const menuItemsFor = (tx) => {
    const photoCount = readAttachments(tx).length;
    return [
      (photoCount || canUploadReceipts) && { key: 'photos', label: photoCount ? copy.photos(photoCount) : copy.addPhoto, onSelect: () => setPhotosFor(tx) },
      correctableAs(tx) && { key: 'correct', label: copy.correct, onSelect: () => openCorrection(tx) },
    ];
  };

  return {
    menuItemsFor,
    openReceipt,
    receipt: { value: receipt, close: () => setReceipt(null) },
    correction: {
      transaction: toCorrect && correctableAs(toCorrect) ? toCorrect : null,
      kind: toCorrect ? correctableAs(toCorrect) : null,
      close: () => setToCorrect(null),
      submit: (payload) => correction.mutate({ transactionId: toCorrect.id, payload, kind: correctableAs(toCorrect) }),
      isPending: correction.isPending,
      error: correctionError,
    },
    photos: {
      transaction: photosFor,
      title: photosFor ? [photosFor.item_name || photosFor.description || photosFor.category, photosFor.reference_code].filter(Boolean).join(' · ') : '',
      close: () => setPhotosFor(null),
      canUpload: canUploadReceipts,
      onUploaded: invalidateLedger,
    },
  };
}
