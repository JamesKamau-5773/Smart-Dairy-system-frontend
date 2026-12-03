import { formatDateTime } from './audit';
import { financeCopy } from '../i18n/finance';

export function formatMoney(value) {
  const amount = Number(value || 0);
  return `KES ${amount.toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** "03 Nov 2026 14:05" in the chosen language; "Not recorded" when there is no readable date. */
export function formatReceiptDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || financeCopy.receipt.notRecorded;
  return formatDateTime(date);
}
