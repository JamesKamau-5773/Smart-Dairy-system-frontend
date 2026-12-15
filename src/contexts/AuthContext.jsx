/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { authApi, normalizeSessionUser } from '../lib/backendApi';
import { clearSession, loadSession, saveSession } from '../lib/sessionStore';
import { tenantRef } from '../lib/tenantRef';
import { describeAuthError, getAuthErrorMessage } from '../lib/authErrorMessages';
import { ACCESS_REFUSED_EVENT, isTenantReason, SESSION_EXPIRED_EVENT, SUBSCRIPTION_REFUSED_EVENT, TENANT_MISMATCH_REASON } from '../lib/sessionEvents';
import { getApiErrorDetails } from '../lib/apiErrors';
import offlineQueue from '../lib/offlineQueue';
import { setFarmTimeZone, setFarmToday } from '../lib/localDate';
import { reportError } from '../lib/telemetry';
import { withSignupSource } from '../lib/signupSource';

const AuthContext = createContext();

const isSessionRejected = (error) => [401, 403].includes(error?.response?.status);

// Reading /me again when the app comes back to the front, at most this often.
const FOCUS_REFRESH_MIN_MS = 30 * 1000;

// The server answered with a session: held changes whose reason is gone (a sign-in, or a farm
// that is writable again) are sent now.
const resumeQueuedChanges = (user) => {
  offlineQueue.resumeHeld(user).catch((error) => reportError(error, { where: 'AuthContext.resumeQueuedChanges' }));
};

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  // The user restored from this device's storage, until GET /auth/me confirms it. Any user the
  // server answered with (sign-in, /me, 2FA) is a different object, so it counts as confirmed.
  const [unconfirmedUser, setUnconfirmedUser] = useState(null);
  const [confirmUnreachable, setConfirmUnreachable] = useState(false);
  // Why the backend ended the session (401 `details.reason`): the sign-in sheet says it, and so
  // does the login page after a full sign-out (`endedReason`, a workspace reason or a saved
  // session refused on reopening).
  const [expiredReason, setExpiredReason] = useState(null);
  const [endedReason, setEndedReason] = useState(null);
  // A refused action was sent for a farm that is no longer the session's (403 tenant_mismatch).
  const [farmUnavailable, setFarmUnavailable] = useState(false);
  // The latest refreshUser and user, for listeners that live as long as the provider.
  const refreshRef = useRef(null);
  const userRef = useRef(null);
  useEffect(() => { userRef.current = currentUser; }, [currentUser]);

  // Drops the session on this device: state, storage, and the request headers that read them.
  const forgetSession = async () => {
    setCurrentUser(null);
    setSessionExpired(false);
    setExpiredReason(null);
    setFarmUnavailable(false);
    await clearSession();
    tenantRef.tenantId = null;
    tenantRef.farmId = null;
  };
  const forgetRef = useRef(forgetSession);
  useEffect(() => { forgetRef.current = forgetSession; });

  // The one way a server answer becomes the current session. Every sign-in answer (login, demo,
  // two-factor, switch farm, register, Google sign-up, invitation claim, password reset) and /me
  // carry the same full session (BR-038), so it is stored as it came: nothing is merged in from
  // the old session and nothing is read again from /me.
  const adoptSession = async (sessionUser) => {
    const user = normalizeSessionUser(sessionUser, { allowCookieSession: true });
    tenantRef.tenantId = user.tenant_id ?? null;
    tenantRef.farmId = user.farm_id ?? null;
    setCurrentUser(user);
    await saveSession(user);
    setSessionExpired(false);
    setExpiredReason(null);
    setEndedReason(null);
    setConfirmUnreachable(false);
    resumeQueuedChanges(user);
    return user;
  };
  const adoptRef = useRef(adoptSession);
  useEffect(() => { adoptRef.current = adoptSession; });

  // Farm calendar dates follow the backend's timezone once the session reports it, and
  // "Today" follows the backend's farm day when it sends one (BR-035).
  useEffect(() => {
    setFarmTimeZone(currentUser?.farm_timezone);
  }, [currentUser?.farm_timezone]);
  useEffect(() => {
    setFarmToday(currentUser?.farm_today);
  }, [currentUser?.farm_today]);

  useEffect(() => {
    const onExpired = (event) => {
      const reason = event?.detail?.reason ?? null;
      if (isTenantReason(reason)) {
        // The workspace is gone, not just the sign-in: back to the login page, which says why.
        setEndedReason(reason);
        forgetRef.current();
        return;
      }
      setExpiredReason(reason);
      setSessionExpired(true);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  // A refused action. The backend says when it was sent for a farm that is no longer the
  // session's (BR-036): the farm-unavailable sheet says so, and reads /me when the farmer goes on.
  // Any other refusal may mean the account's access changed: read /me again (one read at a time).
  // A view-only farm's refusal (SUBSCRIPTION_READ_ONLY / _NOT_STARTED) reads /me too, so the
  // farm's state is shown; it is never a permission problem.
  useEffect(() => {
    let inFlight = null;
    const refresh = () => {
      inFlight ??= Promise.resolve(refreshRef.current?.())
        // Offline or refused: the saved session stands (a 401 ends it through its own event).
        .catch(() => {})
        .finally(() => { inFlight = null; });
    };
    const onRefused = (event) => {
      if (event?.detail?.reason === TENANT_MISMATCH_REASON) {
        setFarmUnavailable(true);
        return;
      }
      refresh();
    };
    window.addEventListener(ACCESS_REFUSED_EVENT, onRefused);
    window.addEventListener(SUBSCRIPTION_REFUSED_EVENT, refresh);
    return () => {
      window.removeEventListener(ACCESS_REFUSED_EVENT, onRefused);
      window.removeEventListener(SUBSCRIPTION_REFUSED_EVENT, refresh);
    };
  }, []);

  // What the account may do (/me `capabilities`, page access) can change on the server while the
  // app is in the background: read /me again when it comes back to the front. Offline, the
  // saved session (and its capabilities) stands.
  useEffect(() => {
    let lastRead = 0;
    const onFront = () => {
      if (document.visibilityState === 'hidden' || !navigator.onLine || !userRef.current) return;
      if (Date.now() - lastRead < FOCUS_REFRESH_MIN_MS) return;
      lastRead = Date.now();
      Promise.resolve(refreshRef.current?.()).catch(() => {});
    };
    window.addEventListener('focus', onFront);
    document.addEventListener('visibilitychange', onFront);
    return () => {
      window.removeEventListener('focus', onFront);
      document.removeEventListener('visibilitychange', onFront);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const bootstrapSession = async () => {
      const savedUser = await loadSession();

      if (savedUser) {
        let restoredUser = null;
        try {
          restoredUser = normalizeSessionUser(savedUser);
        } catch (error) {
          console.warn('Discarding unreadable saved session.', error);
          await clearSession();
        }

        if (restoredUser) {
          // Open the app from the stored session straight away, so farmers can keep
          // working from cached data and the offline queue without a connection.
          tenantRef.tenantId = restoredUser.tenant_id ?? null;
          tenantRef.farmId = restoredUser.farm_id ?? null;
          setUnconfirmedUser(restoredUser);
          setCurrentUser(restoredUser);
          setIsLoading(false);

          // Verify the token in the background. Only an explicit rejection from the
          // server ends the session; no network, timeouts and server errors keep it.
          try {
            const verifiedUser = await authApi.me();
            if (cancelled) return;
            await adoptRef.current(verifiedUser);
          } catch (error) {
            if (cancelled) return;
            if (!isSessionRejected(error)) {
              console.warn('Could not verify the saved session; continuing with it.', error);
              setConfirmUnreachable(true);
              return;
            }

            console.warn('Saved session was rejected by the server.', error);
            if (restoredUser.is_demo === true && error?.response?.status === 401) {
              // An ended demo session gets the demo's own "session ended" sheet (restart or sign up)
              // instead of a silent trip to the log-in page.
              setSessionExpired(true);
              return;
            }
            setEndedReason(getApiErrorDetails(error).reason ?? null);
            await forgetRef.current();
          }
          return;
        }
      }

      try {
        const sessionUser = await authApi.me();

        if (cancelled) {
          return;
        }

        // /me is the whole session (BR-038): nothing to merge in from other routes.
        if (sessionUser) await adoptRef.current(sessionUser);
      } catch (error) {
        // No saved session and no cookie: simply signed out, nothing to explain.
        if (error?.response?.status === 401) await forgetRef.current();
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    bootstrapSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // Password login and the public demo: same answer, same handling.
  const signIn = async (request, flow) => {
    try {
      const user = await adoptSession(await request());
      return { success: true, user };
    } catch (error) {
      const details = describeAuthError(error, flow);
      return { success: false, error: details.message, details };
    }
  };

  const login = (credentials) => signIn(() => authApi.login(credentials), 'login');

  // "Launch live demo": the backend creates the session; whether it is a demo comes from its
  // answer (`is_demo`), never from here.
  const startDemo = () => signIn(() => authApi.demo(), 'demo');

  const register = async (payload) => {
    try {
      await adoptSession(await authApi.register(withSignupSource(payload)));
      return { success: true };
    } catch (error) {
      const flow = payload?.role === 'SUPER_ADMIN' ? 'bootstrap' : 'register';
      const details = describeAuthError(error, flow);
      return { success: false, error: details.message, details };
    }
  };

  const claimAccount = async (payload) => {
    try {
      const user = await adoptSession(await authApi.claimAccount(payload));
      return { success: true, user };
    } catch (error) {
      return { success: false, error: getAuthErrorMessage(error, 'claim') };
    }
  };

  const completeRequiredPasswordReset = async (payload) => {
    try {
      const user = await adoptSession(await authApi.completeRequiredPasswordReset(payload));
      return { success: true, user };
    } catch (error) {
      return { success: false, error: getAuthErrorMessage(error, 'passwordReset') };
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      // Signing out on this phone must not depend on the server; just note the failure.
      reportError(error, { where: 'AuthContext.logout' });
    } finally {
      setEndedReason(null);
      await forgetSession();
    }
  };

  // Re-reads the account from the server: when the app comes back to the front, after a refused
  // action, after Google sign-in set the session cookie, or after a phone was verified. Throws so
  // the caller can show its own error.
  const refreshUser = async () => adoptSession(await authApi.me());
  useEffect(() => { refreshRef.current = refreshUser; });

  // True once the server has answered for the current user in this page load. Farm pages may run
  // on the saved session without it (offline); platform and admin screens wait for it.
  const sessionConfirmed = Boolean(currentUser) && currentUser !== unconfirmedUser;
  // Confirmation failed for lack of a connection (not a rejection): those screens can say so.
  const sessionUnconfirmable = !sessionConfirmed && confirmUnreachable;

  return React.createElement(
    AuthContext.Provider,
    {
      value: {
        currentUser, login, startDemo, register, claimAccount, completeRequiredPasswordReset, logout, adoptSession, refreshUser,
        isLoading, sessionExpired, sessionConfirmed, sessionUnconfirmable,
        expiredReason, endedReason, farmUnavailable, dismissFarmUnavailable: () => setFarmUnavailable(false),
      },
    },
    children,
  );
}

export const useAuth = () => useContext(AuthContext);
