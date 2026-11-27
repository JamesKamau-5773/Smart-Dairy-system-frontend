import { localizedCopy } from './locale';
import { settingsCopy as en } from './settings.en';
import { settingsCopy as sw } from './settings.sw';

/** Farm settings text in the current language (see settings.en.js for the keys). */
export const settingsCopy = localizedCopy({ en, sw });
