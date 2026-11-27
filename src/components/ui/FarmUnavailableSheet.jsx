import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { queryClient } from '../../providers/QueryProvider';
import { getDefaultLandingPath } from '../../lib/landingPath';
import { commonCopy } from '../../i18n/common';
import { reportError } from '../../lib/telemetry';

/**
 * Shown when an action was refused for a farm that is no longer the session's (403 FORBIDDEN,
 * `details.reason: "tenant_mismatch"`, BR-036). It says so plainly; "Continue" reads the account
 * again (/me) and moves on to the farm it opens now, without the old farm's cached data.
 */
export default function FarmUnavailableSheet() {
  const { currentUser, farmUnavailable, dismissFarmUnavailable, refreshUser, logout } = useAuth();
  const [continuing, setContinuing] = useState(false);
  const [failed, setFailed] = useState(false);
  const navigate = useNavigate();
  const copy = commonCopy.farmUnavailable;

  if (!farmUnavailable || !currentUser) return null;

  const continueToFarm = async () => {
    setContinuing(true);
    setFailed(false);
    try {
      const user = await refreshUser();
      queryClient.clear();
      dismissFarmUnavailable();
      navigate(getDefaultLandingPath(user), { replace: true });
    } catch (error) {
      // Offline or the server didn't answer: the sheet stays, and says so.
      reportError(error, { where: 'FarmUnavailableSheet.continue' });
      setFailed(true);
    } finally {
      setContinuing(false);
    }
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
          {failed && <p role="alert" className="mt-2 text-body text-danger">{copy.failed}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={continueToFarm} disabled={continuing} className="btn-command w-full justify-center">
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
