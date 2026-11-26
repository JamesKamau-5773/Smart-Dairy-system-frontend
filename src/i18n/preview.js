import { localizedCopy } from './locale';
import { previewCopy as en } from './preview.en';
import { previewCopy as sw } from './preview.sw';

/** The no-API preview screen's text in the current language (see preview.en.js for the keys). */
export const previewCopy = localizedCopy({ en, sw });
