// Paying the farm's subscription by M-Pesa (backend docs/contracts/frontend-impact-phase-4.md).
// The backend decides every amount, status and date; this file only reads what it sent.

import { getAccountFlags } from './authState';

/** The plans a payment can buy (P3): one month at the monthly price, or twelve at the yearly. */
export const PAY_PLAN = Object.freeze({ MONTHLY: 'MONTHLY', YEARLY: 'YEARLY' });
export const PAY_PLANS = Object.freeze([PAY_PLAN.MONTHLY, PAY_PLAN.YEARLY]);

/** The plan to preselect: the farm's last paid plan (P1 `last_plan`), else monthly. */
export const defaultPayPlan = (subscription) => (
  PAY_PLANS.includes(subscription?.last_plan) ? subscription.last_plan : PAY_PLAN.MONTHLY);

const kes = (value) => (Number.isFinite(value) ? value : null);

/** Each plan's price as the session sent it (whole KES), or null where it sent none. Never computed. */
export const planPrices = (subscription) => ({
  [PAY_PLAN.MONTHLY]: kes(subscription?.monthly_price_kes),
  [PAY_PLAN.YEARLY]: kes(subscription?.yearly_price_kes),
});

/**
 * The number to prefill: the user's phone only when the backend says it is verified (the one the
 * backend uses when `phone` is left out). Empty otherwise. Read for the form; never stored.
 */
export const prefillPayerPhone = (user) => (
  getAccountFlags(user).phone_verified === true && typeof user?.phone_number === 'string' ? user.phone_number : '');

/** A payment's status (P4). Every status but PENDING is final. */
export const PAYMENT_STATUS = Object.freeze({
  PENDING: 'PENDING',
  PAID: 'PAID',
  FAILED: 'FAILED',
  EXPIRED: 'EXPIRED',
  AMOUNT_MISMATCH: 'AMOUNT_MISMATCH',
});

export const isPaymentPending = (payment) => payment?.status === PAYMENT_STATUS.PENDING;

/**
 * How the page follows a PENDING payment (P4): every 5 seconds for the first 2 minutes, then every
 * 30 seconds (the server asks M-Pesa itself at most every 30 seconds after 2 minutes). After 10
 * minutes it stops on its own and offers "Check again" (one read per tap). Measured from when this
 * page started waiting; the server's timestamps are never compared with the device clock.
 */
export const PAYMENT_POLLING = Object.freeze({
  FAST_MS: 5_000,
  FAST_FOR_MS: 2 * 60_000,
  SLOW_MS: 30_000,
  STOP_AFTER_MS: 10 * 60_000,
});

/** The wait before the next read after `elapsedMs` of waiting, or null once the page stops on its own. */
export function nextPollDelay(elapsedMs) {
  if (elapsedMs >= PAYMENT_POLLING.STOP_AFTER_MS) return null;
  return elapsedMs < PAYMENT_POLLING.FAST_FOR_MS ? PAYMENT_POLLING.FAST_MS : PAYMENT_POLLING.SLOW_MS;
}
