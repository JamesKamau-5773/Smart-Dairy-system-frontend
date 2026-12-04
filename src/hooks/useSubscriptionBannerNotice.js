import { useAuth } from '../contexts/AuthContext';
import { subscriptionNotice } from '../lib/subscription';
import { BANNER_SEVERITY } from '../lib/shellBanners';

// How serious each subscription notice is (lib/subscription.js decides which notice applies).
const SEVERITY = Object.freeze({
  not_started: () => BANNER_SEVERITY.BLOCKING, // nothing can be saved until the owner verifies
  read_only: () => BANNER_SEVERITY.BLOCKING, // nothing can be saved until someone renews
  grace: () => BANNER_SEVERITY.WARNING,
  trial: ({ prominent }) => (prominent ? BANNER_SEVERITY.WARNING : BANNER_SEVERITY.INFO),
});

/**
 * The subscription banner's notice for this session, with its severity, or null when it shows
 * nothing (ACTIVE, EXEMPT, no subscription, a status this app does not know).
 */
export function useSubscriptionBannerNotice() {
  const { currentUser } = useAuth();
  const notice = subscriptionNotice(currentUser);
  const severityOf = notice && SEVERITY[notice.kind];
  return severityOf ? { ...notice, severity: severityOf(notice) } : null;
}
