import { hasPageAccess } from './roles';

// Which menu links a user sees, shared by the sidebar and the phone bottom bar so the two never
// disagree: the backend's page access (`page_access`). Hiding a link is a convenience only: the
// backend decides what each user may do.

/** Production Log: the farm's plan and the user's page access include milk records. */
export const canSeeProductionLog = (user) => hasPageAccess(user, 'production');

/** Buyers list: the customers area. */
export const canSeeBuyers = (user) => hasPageAccess(user, 'customers');

/**
 * Breeding: the backend's page gate refuses /api/v1/breeding/* (heats due included) without the
 * `breeding` page, so anything that reads it is shown only with that page.
 */
export const canSeeBreeding = (user) => hasPageAccess(user, 'breeding');

/** Ledger: the finance area. */
export const canSeeLedger = (user) => hasPageAccess(user, 'finance');
