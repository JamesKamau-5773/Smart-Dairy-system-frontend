import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { queryClient } from '../../providers/QueryProvider';
import { getDefaultLandingPath } from '../../lib/roles';
import { commonCopy } from '../../i18n/common';

/**
 * Shown when an action was refused for a farm workspace the account no longer has (403, and
 * /me then reports another workspace). AuthProvider has already read the account again; this
 * only says so plainly and moves on to the farm the account opens now, without the old farm's
 * cached data.
 */
export default function FarmUnavailableSheet() {
  const { currentUser, farmUnavailable, dismissFarmUnavailable, logout } = useAuth();
  const navigate = useNavigate();
  const copy = commonCopy.farmUnavailable;

  if (!farmUnavailable || !currentUser) return null;

  const continueToFarm = () => {
    queryClient.clear();
    dismissFarmUnavailable();
    navigate(getDefaultLandingPath(currentUser), { replace: true });
  };

  const signOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return createPortal(
    // The same layer as the sign-in sheet (SessionExpiredSheet).
    <div className="fixed inset-0 z-[10000] flex items-end justify-center bg-ink-900/50 p-4 sm:items-center">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="farm-unavailable-title"
        aria-describedby="farm-unavailable-message"
        className="w-full max-w-sm space-y-4 rounded-modal border border-ink/10 bg-white p-6"
      >
        <div>
          <h2 id="farm-unavailable-title" className="text-section-title text-ink">{copy.title}</h2>
          <p id="farm-unavailable-message" className="mt-1 text-body text-ink-muted">{copy.message}</p>
        </div>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={continueToFarm} className="btn-command w-full justify-center">
            {copy.continue}
          </button>
          <button type="button" onClick={signOut} className="w-full rounded-button px-4 py-2 text-control text-ink-muted hover:bg-ink/5">
            {commonCopy.session.signOut}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
