// Fired by apiClient when the server rejects the session (401); `detail.reason` is the
// backend's `details.reason`. AuthProvider shows the sign-in sheet over the current page, or
// signs out to the login page when the workspace itself is gone (TENANT_REASONS).
export const SESSION_EXPIRED_EVENT = 'auth:session-expired';

// 401 reasons about the farm workspace, not the sign-in (backend B3): signing in again on the
// same page can't help, so the session ends and the app returns to the login page.
const TENANT_REASONS = new Set(['tenant_missing', 'tenant_invalid', 'tenant_changed']);
export const isTenantReason = (reason) => TENANT_REASONS.has(reason);

// Fired by apiClient when the backend refuses an action (403 FORBIDDEN); `detail.reason` is the
// backend's `details.reason`. With TENANT_MISMATCH_REASON the farm the request was sent for is no
// longer the session's (BR-036): AuthProvider says so. Any other refusal is a plain refusal, and
// AuthProvider reads /me again, since the account's access may have changed since it was saved.
export const ACCESS_REFUSED_EVENT = 'auth:access-refused';
export const TENANT_MISMATCH_REASON = 'tenant_mismatch';

// Fired by both API clients when the backend refuses a request because this is the public demo
// (DEMO_READ_ONLY / DEMO_FEATURE_UNAVAILABLE). `detail.error` is the failed request.
export const DEMO_REFUSED_EVENT = 'auth:demo-refused';

// Fired by both API clients when the backend refuses a request for the platform admin:
// `detail.code` is 'PLATFORM_SCOPE' (a farm route) or 'MFA_REQUIRED' (two-factor not passed).
export const PLATFORM_REFUSED_EVENT = 'auth:platform-refused';

// Fired by both API clients when the backend refuses a write because the farm is view-only
// (402 SUBSCRIPTION_READ_ONLY, 403 SUBSCRIPTION_NOT_STARTED). `detail.code` is the backend's code.
// AuthProvider reads /me again, so the app shows the farm's current state.
export const SUBSCRIPTION_REFUSED_EVENT = 'auth:subscription-refused';
