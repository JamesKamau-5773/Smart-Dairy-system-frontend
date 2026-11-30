import { authCopy } from '../i18n/auth';

/** Groups a base32 key in fours so it is easier to type: "ABCD EFGH …". */
export const groupKey = (secret) => String(secret ?? '').replace(/\s+/g, '').match(/.{1,4}/g)?.join(' ') ?? '';

/** The recovery codes as a text file: a heading, a note, then one code per line. */
export const recoveryCodesText = (codes) => [authCopy.mfa.codesFileHeading, authCopy.mfa.codesFileNote, '', ...codes, ''].join('\n');
