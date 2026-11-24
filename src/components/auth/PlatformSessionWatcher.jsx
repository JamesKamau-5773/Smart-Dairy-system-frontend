import { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { authApi } from '../../lib/backendApi';
import { SESSION_EXPIRED_EVENT } from '../../lib/sessionEvents';
import { isPlatformAdmin } from '../../lib/platformSession';

// After the expiry time, ask the server again this often if it still accepts the token
// (a phone clock that runs fast must not end a session early).
const RECHECK_MS = 60 * 1000;

/**
 * Ends the platform admin's session cleanly when the backend does: 10 minutes before two-factor,
 * 30 after, no refresh tokens (docs/platform-admin.md). At the backend's `session_expires_at`
 * (and whenever the tab comes back into view after it), GET /auth/me decides; only its 401 ends
 * the session. Any other 401 while the platform admin is signed in does the same. The admin goes
 * to the login page with a short message; no sheet, no error toasts. Farm users are not affected.
 * Mounted once inside the router; renders nothing.
 */
export default function PlatformSessionWatcher() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const admin = isPlatformAdmin(currentUser);
  const expiresAt = admin ? currentUser.session_expires_at ?? null : null;
  const verified = currentUser?.mfa_verified === true;
  const ending = useRef(false);

  const endSession = useCallback(async () => {
    if (ending.current) return;
    ending.current = true;
    await logout();
    navigate('/login', { replace: true, state: { notice: verified ? 'platformSessionEnded' : 'twoFactorTimedOut' } });
  }, [logout, navigate, verified]);

  useEffect(() => {
    ending.current = false;
  }, [currentUser]);

  // Any request refused with 401 while the platform admin is signed in.
  useEffect(() => {
    if (!admin) return undefined;
    const onExpired = () => { endSession(); };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [admin, endSession]);

  // The backend's expiry time.
  useEffect(() => {
    const deadline = Date.parse(expiresAt ?? '');
    if (!Number.isFinite(deadline)) return undefined;
    let timer = null;
    let cancelled = false;

    const check = () => {
      if (cancelled) return;
      authApi.me()
        .then(() => { if (!cancelled) timer = setTimeout(check, RECHECK_MS); })
        .catch((error) => {
          if (cancelled) return;
          if (error?.response?.status === 401) endSession();
          else timer = setTimeout(check, RECHECK_MS);
        });
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(check, Math.max(0, deadline - Date.now()) + 1000);
    };
    // Phones pause timers in the background: check as soon as the admin comes back.
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() >= deadline) {
        clearTimeout(timer);
        check();
      }
    };

    schedule();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [expiresAt, endSession]);

  return null;
}
