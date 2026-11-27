import { errorsCopy } from '../i18n/errors';
import { safeServerText } from './apiErrors';

/**
 * Why the backend didn't add one row of a CSV import (`{ row, code?, error }`): the words for its
 * error `code` when it sends one (e.g. NAME_IS_PHONE), else its own English text when that is
 * safe to show, else "Check this row."
 */
export function describeImportRowError(rowError) {
  const byCode = rowError?.code ? errorsCopy.codes[rowError.code] : undefined;
  return byCode ?? safeServerText(rowError?.error) ?? errorsCopy.checkRow;
}
