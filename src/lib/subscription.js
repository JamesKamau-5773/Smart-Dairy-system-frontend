// The farm's subscription as the backend reports it in the session's `subscription` object
// (backend docs/contracts/frontend-impact-phase-2.md S1, Phase 2b B1). The backend decides every
// status and date, live on each request; this file only reads them. No date maths here.

import { getAccountFlags } from './authState';
import { can, CAPABILITY } from './capabilities';

export const SUBSCRIPTION_STATUS = Object.freeze({
  TRIAL: 'TRIAL',
  ACTIVE: 'ACTIVE',
  GRACE: 'GRACE',
  READ_ONLY: 'READ_ONLY',
  NOT_STARTED: 'NOT_STARTED',
  EXEMPT: 'EXEMPT',
});

// The statuses in which the backend refuses every farm write (S2, B1). The farm can still sign
// in and view.
const VIEW_ONLY_STATUSES = new Set([SUBSCRIPTION_STATUS.READ_ONLY, SUBSCRIPTION_STATUS.NOT_STARTED]);

/**
 * The backend's refusals for a view-only farm, by error code (errors.md, Subscription): the HTTP
 * status each comes with, and the subscription status it reports. Both are refused before
 * idempotency, so a refused write keeps its key and can be sent again once the farm is writable.
 */
export const SUBSCRIPTION_REFUSALS = Object.freeze({
  SUBSCRIPTION_READ_ONLY: Object.freeze({ httpStatus: 402, status: SUBSCRIPTION_STATUS.READ_ONLY }),
  SUBSCRIPTION_NOT_STARTED: Object.freeze({ httpStatus: 403, status: SUBSCRIPTION_STATUS.NOT_STARTED }),
});

/**
 * Where the session's farm stands. `status` is the backend's value, or null when it sent no
 * subscription (subscriptions have not started: show nothing). `viewOnly` is true while the
 * backend refuses farm writes (READ_ONLY, NOT_STARTED). The demo and the platform are EXEMPT.
 *
 * @returns {{ status: string|null, viewOnly: boolean }}
 */
export function getSubscriptionState(user) {
  const status = user?.subscription?.status;
  if (typeof status !== 'string' || !status) return { status: null, viewOnly: false };
  return { status, viewOnly: VIEW_ONLY_STATUSES.has(status) };
}

/** True unless the session's subscription says the farm is view-only. */
export const isFarmWritable = (user) => !getSubscriptionState(user).viewOnly;

/**
 * True only when the backend names this user the farm's owner (`account_flags.is_farm_owner`,
 * BR-045): the account whose phone verification starts the trial. Missing is not the owner;
 * nothing here guesses it from the role.
 */
export const isFarmOwner = (user) => getAccountFlags(user).is_farm_owner === true;

/** The owner's words when the backend names this user the owner and there are some, else `text`. */
export const forFarmOwner = (user, ownerText, text) => (isFarmOwner(user) && ownerText != null ? ownerText : text);

/**
 * What the NOT_STARTED banner asks of this user, or null when the farm is not NOT_STARTED:
 * 'verify_phone' for the farm's owner (the backend's `account_flags.is_farm_owner`, BR-045), whose
 * phone verification starts the trial; 'ask_owner' for everyone else, and whenever the backend did
 * not say who the owner is.
 */
export function notStartedPrompt(user) {
  if (getSubscriptionState(user).status !== SUBSCRIPTION_STATUS.NOT_STARTED) return null;
  return isFarmOwner(user) ? 'verify_phone' : 'ask_owner';
}

/** The page that shows the farm's subscription and how to pay (`subscription.pay`). */
export const SUBSCRIPTION_PAGE_PATH = '/settings/subscription';

/**
 * A display choice, not a business rule: the trial banner turns prominent once the backend's
 * `days_left` is this many farm days or fewer.
 */
export const TRIAL_PROMINENT_DAYS = 7;

/** True when the backend lets this user pay for the farm (`subscription.pay`): who sees "Renew". */
export const canPayForFarm = (user) => can(user, CAPABILITY.SUBSCRIPTION_PAY);

// `days_left` as the backend sent it, or null when it sent none. Never worked out here.
const daysLeftOf = (user) => (Number.isInteger(user?.subscription?.days_left) ? user.subscription.days_left : null);

/**
 * What the subscription banner says to this user, or null for nothing (ACTIVE, EXEMPT, no
 * subscription, or a status this app does not know):
 * - `{ kind: 'not_started', prompt }`, prompt as notStartedPrompt gives it;
 * - `{ kind: 'trial', daysLeft, prominent, canPay }`, prominent from TRIAL_PROMINENT_DAYS left;
 * - `{ kind: 'grace', daysLeft, canPay }`, the period has ended but the farm can still save;
 * - `{ kind: 'read_only', canPay }`, the farm can view and export but not change records.
 */
export function subscriptionNotice(user) {
  const { status } = getSubscriptionState(user);
  const daysLeft = daysLeftOf(user);
  const canPay = canPayForFarm(user);
  switch (status) {
    case SUBSCRIPTION_STATUS.NOT_STARTED:
      return { kind: 'not_started', prompt: notStartedPrompt(user) };
    case SUBSCRIPTION_STATUS.TRIAL:
      return { kind: 'trial', daysLeft, prominent: daysLeft !== null && daysLeft <= TRIAL_PROMINENT_DAYS, canPay };
    case SUBSCRIPTION_STATUS.GRACE:
      return { kind: 'grace', daysLeft, canPay };
    case SUBSCRIPTION_STATUS.READ_ONLY:
      return { kind: 'read_only', canPay };
    default:
      return null;
  }
}
