import { can, CAPABILITY } from './capabilities';
import { hasPageAccess } from './roles';

// Which menu links a user sees, shared by the sidebar and the phone bottom bar so the two never
// disagree: the backend's page access (`page_access`). Hiding a link is a convenience only: the
// backend decides what each user may do.

/** Production Log: the farm's plan and the user's page access include milk records. */
export const canSeeProductionLog = (user) => hasPageAccess(user, 'production');

/** Buyers list: the customers area. */
export const canSeeBuyers = (user) => hasPageAccess(user, 'customers');

/** Ledger: the finance area. */
export const canSeeLedger = (user) => hasPageAccess(user, 'finance');

/** AI & Pregnancy (the breeding hub): the breeding page. */
export const canSeeBreeding = (user) => hasPageAccess(user, 'breeding');

/** Heat alerts (heats due): their own capability, not the breeding page, so farm hands see them too. */
export const canSeeHeatsDue = (user) => can(user, CAPABILITY.BREEDING_HEATS_DUE_VIEW);

/** "Log heat" on a heat alert: its own capability, not the breeding page. */
export const canLogHeat = (user) => can(user, CAPABILITY.BREEDING_HEAT_OBSERVATION_CREATE);
