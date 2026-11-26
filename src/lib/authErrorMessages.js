import { authCopy } from '../i18n/auth';
import { errorsCopy } from '../i18n/errors';
import { getApiErrorCode, internalErrorMessage, isInternalError, messageForCode } from './apiErrors';
import { describeFieldDetail, getServerFieldErrors } from './serverFieldErrors';

// Turns auth API failures into farmer-friendly text, by the backend's `code` (errors.md) through
// the shared reader (apiErrors.js). A sign-in flow may word a code for itself
// (authCopy.errors.byFlow); everything else reads errorsCopy.codes.

const { errors: copy } = authCopy;

function getRawFieldErrors(data) {
  const errors = data?.fields ?? data?.field_errors ?? data?.errors;
  if (!errors || typeof errors !== 'object' || Array.isArray(errors)) return null;
  return errors;
}

function getFieldErrorSummary(data) {
  const errors = getRawFieldErrors(data);
  if (!errors) return null;

  const messages = Object.entries(errors)
    .slice(0, 4)
    .map(([field, detail]) => {
      const label = copy.fieldLabels[field] ?? field.replaceAll('_', ' ');
      return `${label}: ${describeFieldDetail(detail)}`;
    });

  return messages.length ? messages.join(' ') : null;
}

// Auth flows read the same envelope `code` as every other API call.
export const getAuthErrorCode = getApiErrorCode;

/** Seconds from the `Retry-After` header on a 429, or null. */
export function getRetryAfterSeconds(error) {
  if (error?.response?.status !== 429) return null;
  const headers = error.response.headers ?? {};
  const raw = typeof headers.get === 'function' ? headers.get('retry-after') : headers['retry-after'] ?? headers['Retry-After'];
  const seconds = Number.parseInt(raw, 10);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

/** Backend password rule ids from a WEAK_PASSWORD response. */
export function getPasswordViolationsFromError(error) {
  const violations = error?.response?.data?.violations;
  return getAuthErrorCode(error) === 'WEAK_PASSWORD' && Array.isArray(violations) ? violations : [];
}

// Codes that are about one input, so the message can sit next to that field.
const CODE_FIELDS = {
  INVALID_PHONE: 'phone_number',
  PHONE_IN_USE: 'phone_number',
  PHONE_REQUIRED: 'phone_number',
  EMAIL_IN_USE: 'email',
  WEAK_PASSWORD: 'password',
  PASSWORD_MISMATCH: 'confirm_password',
  INVALID_BOOTSTRAP_KEY: 'bootstrap_key',
};

/** `{ field: message }` for showing server validation next to each input (shared reader). */
export function getFieldErrorsFromError(error) {
  return getServerFieldErrors(error, {
    codeFields: CODE_FIELDS,
    codeMessage: (code) => {
      const violation = getPasswordViolationsFromError(error)[0];
      return (violation && authCopy.password.errors[violation]) ?? copy.byFlow.default[code] ?? errorsCopy.codes[code];
    },
  });
}

/** The flow's own words for some codes, over the words every sign-in flow shares. */
function flowOverrides(flowCopy) {
  const overrides = { ...copy.byFlow.default, ...flowCopy };
  // A service that's down reads as this flow's "couldn't … right now".
  if (flowCopy.server) {
    overrides.SERVICE_UNAVAILABLE = flowCopy.server;
    overrides.UPSTREAM_ERROR = flowCopy.server;
  }
  return overrides;
}

export function getAuthErrorMessage(error, flow) {
  if (!error?.response) return copy.network;

  const { status, data } = error.response;

  if (status === 429) {
    const seconds = getRetryAfterSeconds(error);
    return seconds ? copy.rateLimitedFor(seconds) : copy.rateLimited;
  }
  if (isInternalError(error)) return internalErrorMessage(error);

  const flowCopy = copy.byFlow[flow] ?? copy.byFlow.default;
  if (getAuthErrorCode(error) === 'VALIDATION_ERROR') {
    const summary = getFieldErrorSummary(data);
    if (summary) return summary;
  }
  const codeMessage = messageForCode(error, flowOverrides(flowCopy));
  if (codeMessage) return codeMessage;

  // No backend code: a gateway or proxy answered.
  if (status >= 500) return flowCopy.server ?? errorsCopy.server;
  return flowCopy.fallback ?? copy.byFlow.default.fallback;
}

/**
 * Everything a form needs from a failed auth call, so screens don't each
 * re-parse the error.
 */
export function describeAuthError(error, flow) {
  return {
    message: getAuthErrorMessage(error, flow),
    status: error?.response?.status ?? null,
    code: getAuthErrorCode(error),
    retryAfter: getRetryAfterSeconds(error),
    fieldErrors: getFieldErrorsFromError(error),
    passwordViolations: getPasswordViolationsFromError(error),
  };
}
