import { errorsCopy } from '../i18n/errors';
import { safeServerText } from './apiErrors';
import { describeFieldDetail } from './serverFieldErrors';
import { humanizeEnum } from './enumLabel';

// Codes that only say what kind of failure it was: the row's `fields` say more.
const GENERAL_CODES = new Set(['VALIDATION_ERROR']);

/**
 * Why the backend didn't add one row of a CSV import (`{ row, code, error, fields? }`, BR-043):
 * the words for its `code` (MEMBER_ROLE_REQUIRED, NAME_IS_PHONE, CONFLICT…); for a general code,
 * each field it names with its reason ("Phone number: Check this value."), labelled by
 * `fieldLabels` (field → label); else its own English text when that is safe to show; else
 * "Check this row."
 */
export function describeImportRowError(rowError, fieldLabels = {}) {
  const code = rowError?.code;
  if (code && !GENERAL_CODES.has(code) && errorsCopy.codes[code]) return errorsCopy.codes[code];
  const fields = Object.entries(rowError?.fields ?? {});
  if (fields.length) {
    return fields.map(([field, reason]) => `${fieldLabels[field] ?? humanizeEnum(field)}: ${describeFieldDetail(reason)}`).join(' ');
  }
  return (code && errorsCopy.codes[code]) || safeServerText(rowError?.error) || errorsCopy.checkRow;
}
