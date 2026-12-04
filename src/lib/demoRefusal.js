import { getApiErrorCode, isDemoRefusal, isSubscriptionRefusal } from './apiErrors';
import { DEMO_REFUSED_EVENT, SUBSCRIPTION_REFUSED_EVENT } from './sessionEvents';

/**
 * The one place a demo refusal (403 DEMO_READ_ONLY / DEMO_FEATURE_UNAVAILABLE) is noticed.
 * Both API clients call it from their response interceptors; DemoRefusalNotice turns the event
 * into the sign-up prompt. The request still fails, so the page stops its spinner as usual.
 */
export function notifyDemoRefusal(error) {
  if (!isDemoRefusal(error)) return;
  window.dispatchEvent(new CustomEvent(DEMO_REFUSED_EVENT, { detail: { error } }));
}

/**
 * The one place a view-only farm's refusal (402 SUBSCRIPTION_READ_ONLY / 403
 * SUBSCRIPTION_NOT_STARTED) is noticed, from both API clients' interceptors. AuthProvider reads
 * the session again so the app shows the farm's state; the request still fails with its message.
 */
export function notifySubscriptionRefusal(error) {
  if (!isSubscriptionRefusal(error)) return;
  window.dispatchEvent(new CustomEvent(SUBSCRIPTION_REFUSED_EVENT, { detail: { code: getApiErrorCode(error) } }));
}
