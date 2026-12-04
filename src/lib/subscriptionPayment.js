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
