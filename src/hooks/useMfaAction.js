import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useAsyncAction } from './useAsyncAction';
import { MFA_FAILURES, mfaFailure, retryTime } from '../lib/mfaErrors';
import { authCopy } from '../i18n/auth';

const { mfa: copy } = authCopy;

/**
 * One two-factor request, with the same pending/error/rate-limit state as every auth button.
 * When the backend says the pre-2FA session is over (any 401 other than a wrong code), the
 * stored session is cleared and the admin goes back to log in with a message saying why.
 *
 * `failure` is one of MFA_FAILURES; `message(options)` is what to show for it.
 */
export function useMfaAction(action) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const asyncAction = useAsyncAction(action, 'mfa');
  const { run: runAction } = asyncAction;
  const [retryAt, setRetryAt] = useState(null);

  const run = useCallback(async (...args) => {
    const result = await runAction(...args);
    if (result.ok) return result;
    const failure = mfaFailure(result.error);
    if (failure === MFA_FAILURES.RATE_LIMITED && result.error.retryAfter) {
      setRetryAt(retryTime(result.error.retryAfter));
    }
    if (failure === MFA_FAILURES.SESSION_EXPIRED) {
      await logout();
      navigate('/login', { replace: true, state: { notice: 'twoFactorTimedOut' } });
    }
    return result;
  }, [runAction, logout, navigate]);

  const failure = mfaFailure(asyncAction.error);

  /** The text for the current failure; `recovery` words a wrong code as a recovery code. */
  const message = ({ recovery = false } = {}) => {
    if (!asyncAction.error) return '';
    if (failure === MFA_FAILURES.INVALID_CODE) return recovery ? copy.invalidRecoveryCode : copy.invalidCode;
    if (failure === MFA_FAILURES.RATE_LIMITED && retryAt) return copy.rateLimitedUntil(retryAt);
    if (failure === MFA_FAILURES.NOT_CONFIGURED) return copy.notConfigured;
    return asyncAction.error.message;
  };

  return { ...asyncAction, run, failure, message };
}
