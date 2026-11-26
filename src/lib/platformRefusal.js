import { getApiErrorCode } from './apiErrors';
import { PLATFORM_REFUSED_EVENT } from './sessionEvents';

// The backend's refusals for the platform admin's session (docs/platform-admin.md).
const PLATFORM_CODES = new Set(['PLATFORM_SCOPE', 'MFA_REQUIRED']);

/** True for 403 PLATFORM_SCOPE (a farm route) or 403 MFA_REQUIRED (two-factor not passed). */
export function isPlatformRefusal(error) {
  return error?.response?.status === 403 && PLATFORM_CODES.has(getApiErrorCode(error));
}

/**
 * The one place a platform refusal is noticed. Both API clients call it from their response
 * interceptors; PlatformRefusalRedirect moves the admin to the right screen. Returns true when it
 * fired, so the client can hold the request instead of letting the page show an error.
 */
export function notifyPlatformRefusal(error) {
  if (!isPlatformRefusal(error)) return false;
  window.dispatchEvent(new CustomEvent(PLATFORM_REFUSED_EVENT, { detail: { code: getApiErrorCode(error) } }));
  return true;
}

/**
 * A request that never settles. The page that made it is about to be replaced by the platform
 * screen, so it should neither show an error nor act on a result.
 */
export const heldRequest = () => new Promise(() => {});
