import { useAuth } from '../../contexts/AuthContext';
import AlertBanner from '../ui/AlertBanner';
import PageSkeleton from '../ui/PageSkeleton';
import { accessCopy as copy } from '../../i18n/access';
import { reportError } from '../../lib/telemetry';

/**
 * Shows its children only once the server has confirmed the account in this page load
 * (GET /auth/me), never on a role read from this device's storage alone. Used for the platform
 * and admin screens; farm pages may still open from the saved session while offline.
 * While /me is on its way: a skeleton. When it couldn't be reached: say so, with a retry.
 */
export default function ConfirmedSessionGate({ children, variant }) {
  const { sessionConfirmed, sessionUnconfirmable, refreshUser } = useAuth();
  if (sessionConfirmed) return children;
  if (!sessionUnconfirmable) return <PageSkeleton variant={variant} label={copy.checkingAccount} />;

  const retry = () => refreshUser().catch((error) => reportError(error, { where: 'ConfirmedSessionGate.retry' }));
  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <AlertBanner type="warning" title={copy.confirmTitle} message={copy.confirmMessage} onRetry={retry} />
    </div>
  );
}
