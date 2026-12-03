import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import AlertBanner from '../ui/AlertBanner';
import { SUBSCRIPTION_PAGE_PATH, subscriptionNotice } from '../../lib/subscription';
import { shellCopy } from '../../i18n/shell';

const { subscription: copy } = shellCopy;

// The AlertBanner props for each notice; `go(label, path)` builds a link. Quiet states are a
// compact info line; a trial near its end, grace and read-only are full-size warnings. The
// app's existing banner, colours and icons only.
const quiet = (message, action) => ({ type: 'info', compact: true, message, action });
const prominent = (message, action) => ({ type: 'warning', message, action });

const BANNERS = {
  not_started: ({ prompt }, go) => (prompt === 'verify_phone'
    ? quiet(copy.notStartedOwner, go(copy.notStartedOwnerAction, '/verify-phone'))
    : quiet(copy.notStartedMember)),
  trial: ({ daysLeft, prominent: near, canPay }, go) => (near
    ? prominent(copy.trial(daysLeft), canPay ? go(copy.howToPay, SUBSCRIPTION_PAGE_PATH) : undefined)
    : quiet(copy.trial(daysLeft))),
  grace: ({ daysLeft, canPay }, go) => (canPay
    ? prominent(copy.grace(daysLeft), go(copy.renew, SUBSCRIPTION_PAGE_PATH))
    : prominent(`${copy.grace(daysLeft)} ${copy.askOwnerToRenew}`)),
  read_only: ({ canPay }, go) => (canPay
    ? prominent(copy.readOnlyOwner, go(copy.renew, SUBSCRIPTION_PAGE_PATH))
    : prominent(copy.readOnlyMember)),
};

/**
 * The farm's subscription state on every app page, as the backend reports it in the session
 * (lib/subscription.js decides what applies; this only renders it). Not dismissible: each state
 * lasts exactly as long as the backend reports it. Nothing for ACTIVE, EXEMPT or no subscription.
 */
export default function SubscriptionBanner() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const notice = subscriptionNotice(currentUser);
  const toBanner = notice && BANNERS[notice.kind];
  if (!toBanner) return null;

  const go = (label, path) => ({ label, onClick: () => navigate(path) });
  return (
    <div className="px-4 pt-4 sm:px-6 md:px-8">
      <AlertBanner {...toBanner(notice, go)} />
    </div>
  );
}
