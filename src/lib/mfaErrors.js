import { getLocale, LOCALES } from '../i18n/locale';

// What a failed two-factor request means for the screen, from the backend's answer
// (docs/platform-admin.md). `details` is describeAuthError's result.
export const MFA_FAILURES = Object.freeze({
  INVALID_CODE: 'invalidCode',
  RATE_LIMITED: 'rateLimited',
  NOT_CONFIGURED: 'notConfigured',
  SESSION_EXPIRED: 'sessionExpired',
  ALREADY_ENROLLED: 'alreadyEnrolled',
  NOT_ENROLLED: 'notEnrolled',
  NOT_STARTED: 'enrolmentNotStarted',
  OTHER: 'other',
});

const BY_CODE = Object.freeze({
  MFA_INVALID_CODE: MFA_FAILURES.INVALID_CODE,
  RATE_LIMITED: MFA_FAILURES.RATE_LIMITED,
  MFA_NOT_CONFIGURED: MFA_FAILURES.NOT_CONFIGURED,
  MFA_ALREADY_ENROLLED: MFA_FAILURES.ALREADY_ENROLLED,
  MFA_NOT_ENROLLED: MFA_FAILURES.NOT_ENROLLED,
  MFA_ENROLLMENT_NOT_STARTED: MFA_FAILURES.NOT_STARTED,
});

/**
 * A wrong code is `401 MFA_INVALID_CODE`; any other 401 means the pre-2FA session (10 minutes)
 * has expired or was revoked, so the admin has to sign in with the password again.
 */
export function mfaFailure(details) {
  if (!details) return null;
  if (BY_CODE[details.code]) return BY_CODE[details.code];
  if (details.status === 429) return MFA_FAILURES.RATE_LIMITED;
  if (details.status === 401) return MFA_FAILURES.SESSION_EXPIRED;
  return MFA_FAILURES.OTHER;
}

/** The clock time `seconds` from `now`, in the current language ("14:32"). */
export function retryTime(seconds, now = new Date()) {
  const at = new Date(now.getTime() + Math.max(0, Number(seconds) || 0) * 1000);
  return new Intl.DateTimeFormat(LOCALES[getLocale()]?.htmlLang ?? 'en-KE', { hour: '2-digit', minute: '2-digit' }).format(at);
}
