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
  UNAUTHENTICATED: MFA_FAILURES.SESSION_EXPIRED,
});

/**
 * A wrong code is `401 MFA_INVALID_CODE`; `401 UNAUTHENTICATED` means the pre-2FA session
 * (10 minutes) has expired or was revoked, so the admin has to sign in with the password again.
 */
export function mfaFailure(details) {
  if (!details) return null;
  return BY_CODE[details.code] ?? MFA_FAILURES.OTHER;
}

