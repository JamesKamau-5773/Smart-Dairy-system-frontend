import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import AlertBanner from '../ui/AlertBanner';
import { notStartedPrompt } from '../../lib/subscription';
import { shellCopy } from '../../i18n/shell';

const { subscription: copy } = shellCopy;

/**
 * The farm's subscription state on every app page, as the backend reports it in the session.
 * Phase 2b: while the farm is NOT_STARTED (view-only until its owner verifies their phone), the
 * owner is sent to /verify-phone and everyone else is told to ask the owner. Not dismissible:
 * it lasts exactly as long as the state does.
 */
export default function SubscriptionBanner() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const prompt = notStartedPrompt(currentUser);
  if (!prompt) return null;

  return (
    <div className="px-4 pt-4 sm:px-6 md:px-8">
      <AlertBanner
        type="info"
        compact
        message={prompt === 'verify_phone' ? copy.notStartedOwner : copy.notStartedMember}
        action={prompt === 'verify_phone' ? { label: copy.notStartedOwnerAction, onClick: () => navigate('/verify-phone') } : undefined}
      />
    </div>
  );
}
