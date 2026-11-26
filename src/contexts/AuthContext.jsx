/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { authApi, normalizeSessionUser, normalizeTenantProfile, tenantApi } from '../lib/backendApi';
import { clearSession, loadSession, saveSession } from '../lib/sessionStore';
import { tenantRef } from '../lib/tenantRef';
import { describeAuthError, getAuthErrorMessage } from '../lib/authErrorMessages';
import { ACCESS_REFUSED_EVENT, isTenantReason, SESSION_EXPIRED_EVENT } from '../lib/sessionEvents';
import { getApiErrorDetails } from '../lib/apiErrors';
import offlineQueue from '../lib/offlineQueue';
import { setFarmTimeZone, setFarmToday } from '../lib/localDate';
import { reportError } from '../lib/telemetry';

const AuthContext = createContext();

const isSessionRejected = (error) => [401, 403].includes(error?.response?.status);

// Reading /me again when the app comes back to the front, at most this often.
const FOCUS_REFRESH_MIN_MS = 30 * 1000;

// The server accepted a session again: changes that waited for a sign-in are sent now.
const resumeQueuedChanges = () => {
  offlineQueue.resumeAfterSignIn().catch((error) => reportError(error, { where: 'AuthContext.resumeQueuedChanges' }));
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
  // A refused action whose X-Tenant-ID no longer matches the account's workspace (/me says so).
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

  // A refused action may mean the account's access or workspace changed: read /me again (one
  // read at a time). If the workspace the page sent is no longer the account's, say so.
  useEffect(() => {
    let inFlight = null;
    const onRefused = (event) => {
      const sentTenantId = event?.detail?.tenantId ?? null;
      inFlight ??= Promise.resolve(refreshRef.current?.())
        .then((user) => {
          if (user && sentTenantId != null && String(user.tenant_id) !== String(sentTenantId)) setFarmUnavailable(true);
        })
        // Offline or refused: the saved session stands (a 401 ends it through its own event).
        .catch(() => {})
        .finally(() => { inFlight = null; });
    };
    window.addEventListener(ACCESS_REFUSED_EVENT, onRefused);
    return () => window.removeEventListener(ACCESS_REFUSED_EVENT, onRefused);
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
          tenantRef.tenantId = restoredUser.tenant_id ?? restoredUser.cooperative_id ?? null;
          tenantRef.farmId = restoredUser.farm_id ?? null;
          setUnconfirmedUser(restoredUser);
          setCurrentUser(restoredUser);
          setIsLoading(false);

          // Verify the token in the background. Only an explicit rejection from the
          // server ends the session; no network, timeouts and server errors keep it.
          try {
            const verifiedUser = await authApi.me();
            if (cancelled) return;

            const normalizedUser = normalizeSessionUser(verifiedUser);
            tenantRef.tenantId = normalizedUser.tenant_id ?? normalizedUser.cooperative_id ?? null;
            tenantRef.farmId = normalizedUser.farm_id ?? null;
            setCurrentUser(normalizedUser);
            await saveSession(normalizedUser);
            resumeQueuedChanges();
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

        if (sessionUser) {
          let mergedUser = sessionUser;

          // The platform admin has no farm tenant profile (and before two-factor the backend
          // refuses it with 403 MFA_REQUIRED).
          if (sessionUser.is_platform_admin !== true) {
            try {
              const profile = await tenantApi.profile();
              mergedUser = normalizeTenantProfile(profile, sessionUser);
            } catch {
              // Tenant profile can fail for roles that do not belong to a specific cooperative.
            }
          }

          const normalizedUser = normalizeSessionUser(mergedUser);
          setCurrentUser(normalizedUser);
          await saveSession(normalizedUser);
          resumeQueuedChanges();
        }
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

  // The one way a sign-in becomes the current session: password login and the public demo both
  // end here, so the app treats them the same after this point.
  const signIn = async (request, flow) => {
    try {
      const user = await request();

      setCurrentUser(user);
      await saveSession(user);
      setSessionExpired(false);
      setExpiredReason(null);
      setEndedReason(null);
      resumeQueuedChanges();
      // The sign-in answer has no `capabilities`; /me has them (and confirms the rest).
      Promise.resolve(refreshRef.current?.()).catch(() => {});

      return { success: true, user };
    } catch (error) {
      const details = describeAuthError(error, flow);
      return { success: false, error: details.message, details };
    }
  };

  const login = (credentials) => signIn(() => authApi.login(credentials), 'login');

  // "Try the live demo": the backend creates the session; whether it is a demo comes from its
  // answer (`is_demo`), never from here.
  const startDemo = () => signIn(() => authApi.demo(), 'demo');

  const register = async (payload) => {
    try {
      const user = await authApi.register(payload);

      setCurrentUser(user);
      await saveSession(user);

      return { success: true };
    } catch (error) {
      const flow = payload?.role === 'SUPER_ADMIN' ? 'bootstrap' : 'register';
      const details = describeAuthError(error, flow);
      return { success: false, error: details.message, details };
    }
  };

  const claimAccount = async (payload) => {
    try {
      const user = await authApi.claimAccount(payload);

      setCurrentUser(user);
      await saveSession(user);

      return { success: true, user };
    } catch (error) {
      return { success: false, error: getAuthErrorMessage(error, 'claim') };
    }
  };

  const completeRequiredPasswordReset = async (payload) => {
    try {
      const user = await authApi.completeRequiredPasswordReset(payload);

      setCurrentUser(user);
      await saveSession(user);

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

  // Exposed for TenantContext to update the active farm seamlessly
  const updateSession = async (updatedUser) => {
    const normalizedUser = normalizeSessionUser(updatedUser);
    setCurrentUser(normalizedUser);
    await saveSession(normalizedUser);
  };

  // Re-reads the account from the server, e.g. after Google sign-in set the session
  // cookie or a phone was verified. Throws so the caller can show its own error.
  const refreshUser = async () => {
    const user = await authApi.me();
    await updateSession(user);
    setSessionExpired(false);
    setExpiredReason(null);
    setConfirmUnreachable(false);
    resumeQueuedChanges();
    return normalizeSessionUser(user);
  };
  useEffect(() => { refreshRef.current = refreshUser; });

  // Passing two-factor issues a new token and revokes the one it was made with: store the new
  // session in place of the old one (sessionStorage, IndexedDB, and the request headers that read
  // them), then read the account back from /me with it. If /me can't be reached the new session
  // from the 2FA answer stands.
  const replaceSession = async (session) => {
    await updateSession(session);
    setSessionExpired(false);
    try {
      return await refreshUser();
    } catch (error) {
      reportError(error, { where: 'AuthContext.replaceSession' });
      return normalizeSessionUser(session);
    }
  };

  // True once the server has answered for the current user in this page load. Farm pages may run
  // on the saved session without it (offline); platform and admin screens wait for it.
  const sessionConfirmed = Boolean(currentUser) && currentUser !== unconfirmedUser;
  // Confirmation failed for lack of a connection (not a rejection): those screens can say so.
  const sessionUnconfirmable = !sessionConfirmed && confirmUnreachable;

  return React.createElement(
    AuthContext.Provider,
    {
      value: {
        currentUser, login, startDemo, register, claimAccount, completeRequiredPasswordReset, logout, updateSession, refreshUser, replaceSession,
        isLoading, sessionExpired, sessionConfirmed, sessionUnconfirmable,
        expiredReason, endedReason, farmUnavailable, dismissFarmUnavailable: () => setFarmUnavailable(false),
      },
    },
    children,
  );
}

export const useAuth = () => useContext(AuthContext);
