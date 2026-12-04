import { errorsCopy } from '../i18n/errors';
import { getLocale } from '../i18n/locale';
import { SUBSCRIPTION_REFUSALS } from './subscription';

// The backend's error envelope: `{ code, error, details?, ...extra }` (backend
// docs/contracts/errors.md). Branch on `code`, never on the `error` text, which is English for
// people and may change. This file is the one place that turns a failed request into words;
// the words themselves are errorsCopy.codes.

/** The machine-readable `code` of a failed request, or null. */
export function getApiErrorCode(error) {
  const code = error?.response?.data?.code;
  return typeof code === 'string' ? code : null;
}

/** The response body of a failed request (for extra fields such as `can_archive`), or {}. */
export function getApiErrorBody(error) {
  const data = error?.response?.data;
  return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

/** `details` of the envelope (for example `details.reason` on UNAUTHENTICATED), or {}. */
export function getApiErrorDetails(error) {
  const details = getApiErrorBody(error).details;
  return details && typeof details === 'object' && !Array.isArray(details) ? details : {};
}

/** The response's `X-Request-ID` header (exposed to the browser since backend Phase 1b), or null. */
export function getRequestId(error) {
  const headers = error?.response?.headers;
  if (!headers) return null;
  const raw = typeof headers.get === 'function' ? headers.get('x-request-id') : headers['x-request-id'] ?? headers['X-Request-ID'];
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

/** Seconds from the `Retry-After` header on a 429 (exposed since backend Phase 1b), or null. */
export function getRetryAfterSeconds(error) {
  if (error?.response?.status !== 429) return null;
  const headers = error.response.headers ?? {};
  const raw = typeof headers.get === 'function' ? headers.get('retry-after') : headers['retry-after'] ?? headers['Retry-After'];
  const seconds = Number.parseInt(raw, 10);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

/** A 429's words: how long to wait, relative ("Try again in 3 minutes"), when the backend said. */
export function rateLimitMessage(error) {
  const seconds = getRetryAfterSeconds(error);
  return seconds ? errorsCopy.rateLimitedFor(seconds) : errorsCopy.codes.RATE_LIMITED;
}

/**
 * Every 500 reads the same: one generic message and the request id, so a farmer can quote it
 * on WhatsApp. The backend keeps the details in its log under that id.
 */
export function internalErrorMessage(error) {
  const requestId = getRequestId(error);
  const message = errorsCopy.codes.INTERNAL_ERROR;
  return requestId ? `${message} ${errorsCopy.reference(requestId)}` : message;
}

/** True for a 500: callers show internalErrorMessage, never their own fallback. */
export const isInternalError = (error) => error?.response?.status === 500;

const TECHNICAL_TEXT = /sql|database|constraint|integrity|traceback|exception|stack trace|foreign key|not null|unique key|relation .* does not exist|column .* does not exist|sqlalchemy|sqlite|psycopg|request failed with status code|network error/i;
const MAX_SERVER_TEXT = 240;

/**
 * Free text from the server (or the app) that may be shown as it is: English readers only, short,
 * and nothing that reads like an internal error. Null otherwise.
 */
export function safeServerText(text) {
  if (getLocale() !== 'en' || typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > MAX_SERVER_TEXT || TECHNICAL_TEXT.test(trimmed)) return null;
  return trimmed;
}

// Codes that only say what kind of failure it was: the backend's own sentence says more, so
// English readers get it (when safe) before the code's general words.
const SERVER_TEXT_CODES = new Set(['VALIDATION_ERROR', 'CONFLICT', 'UNPROCESSABLE']);

// 5xx codes the backend derives from the status alone: the screen's own "couldn't save, your
// entry is still here" says more than they do.
const STATUS_ONLY_SERVER_CODES = new Set(['UPSTREAM_ERROR', 'SERVICE_UNAVAILABLE']);

// Subscription and demo refusals, by `code` (backend docs/contracts/errors.md). The backend
// decides when they apply; errorsCopy.plan holds only the words the farmer sees.
const DEMO_CODES = new Set(['DEMO_READ_ONLY', 'DEMO_FEATURE_UNAVAILABLE']);

/** True when the backend refused a request because this is the public demo (403 + demo code). */
export function isDemoRefusal(error) {
  return error?.response?.status === 403 && DEMO_CODES.has(getApiErrorCode(error));
}

/**
 * True when the backend refused a write because the farm is view-only: 402 SUBSCRIPTION_READ_ONLY
 * or 403 SUBSCRIPTION_NOT_STARTED, each with its own status (SUBSCRIPTION_REFUSALS). Not a
 * permission refusal: the session is read again and the farm's state shown, never "no access".
 */
export function isSubscriptionRefusal(error) {
  const refusal = SUBSCRIPTION_REFUSALS[getApiErrorCode(error)];
  return Boolean(refusal) && error?.response?.status === refusal.httpStatus;
}

/** A clear message for a subscription or demo refusal, or null for any other error. */
export function getPlanErrorMessage(error) {
  if (!isDemoRefusal(error) && !isSubscriptionRefusal(error)) return null;
  return errorsCopy.plan[getApiErrorCode(error)];
}

/**
 * The words for the backend's error code, or null when it sent none we know. `override` lets a
 * sign-in flow word a code for itself first (authErrorMessages.js).
 */
export function messageForCode(error, override = {}) {
  const code = getApiErrorCode(error);
  if (!code) return null;
  if (SERVER_TEXT_CODES.has(code)) {
    const serverText = safeServerText(getApiErrorBody(error).error);
    if (serverText) return serverText;
  }
  return override[code] ?? errorsCopy.codes[code] ?? null;
}

/**
 * A message for a failed request: the plan/demo words, then the one 500 message with its
 * reference, then the words for the backend's `code`. Other 5xx without words of their own
 * (a status-only code, or a gateway page with no code) get the caller's fallback, as does any
 * other response without a code.
 *
 * @param {unknown} error The failed request.
 * @param {string} [fallback] What to say when nothing more specific is known.
 * @returns {string}
 */
export function getApiErrorMessage(error, fallback = errorsCopy.fallback) {
  if (!error?.response) {
    if (error?.isAxiosError || error?.code === 'ERR_NETWORK' || error?.code === 'ECONNABORTED') {
      return errorsCopy.network;
    }
    return safeServerText(error?.message) ?? (fallback || errorsCopy.generic);
  }

  const planMessage = getPlanErrorMessage(error);
  if (planMessage) return planMessage;
  if (isInternalError(error)) return internalErrorMessage(error);
  if (error.response.status === 429) return rateLimitMessage(error);

  const code = getApiErrorCode(error);
  if (error.response.status >= 500 && (!code || STATUS_ONLY_SERVER_CODES.has(code))) {
    return fallback || errorsCopy.server;
  }
  return messageForCode(error) ?? (fallback || errorsCopy.generic);
}
