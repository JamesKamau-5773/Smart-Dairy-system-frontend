import { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import AlertBanner from '../../components/ui/AlertBanner';
import AuthLayout from '../../components/auth/AuthLayout';
import SubmitButton from '../../components/auth/SubmitButton';
import { TextField } from '../../components/auth/AuthFields';
import OneTimeCodeField from '../../components/auth/mfa/OneTimeCodeField';
import SignOutButton from '../../components/auth/mfa/SignOutButton';
import { useMfaAction } from '../../hooks/useMfaAction';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { authApi } from '../../lib/backendApi';
import { getGateRoute } from '../../lib/authState';
import { getDefaultLandingPath } from '../../lib/roles';
import { MFA_FAILURES } from '../../lib/mfaErrors';
import { PLATFORM_ROUTES, PLATFORM_STEPS, platformStep } from '../../lib/platformSession';
import { authCopy } from '../../i18n/auth';

const { mfa: copy } = authCopy;
const nextPathFor = (user) => getGateRoute(user) ?? getDefaultLandingPath(user);

/**
 * The platform admin's second sign-in step: a code from the authenticator app, or one of the
 * recovery codes. Shown while /me says `mfa_enrolled: true, mfa_verified: false`.
 */
export default function MfaVerifyPage() {
  const { currentUser, replaceSession, refreshUser } = useAuth();
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const [useRecovery, setUseRecovery] = useState(false);
  const [code, setCode] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [fieldError, setFieldError] = useState('');
  const verify = useMfaAction(authApi.mfaVerify);
  const fieldRef = useRef(null);

  const step = platformStep(currentUser);
  if (step === PLATFORM_STEPS.ENROL) return <Navigate to={PLATFORM_ROUTES[PLATFORM_STEPS.ENROL]} replace />;
  if (step === PLATFORM_STEPS.READY) return <Navigate to={nextPathFor(currentUser)} replace />;

  const switchMethod = () => {
    setUseRecovery((current) => !current);
    setFieldError('');
    verify.clearError();
    setTimeout(() => fieldRef.current?.focus(), 0);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFieldError('');
    const entered = useRecovery ? recoveryCode.trim() : code;
    if (useRecovery ? !entered : entered.length !== 6) {
      setFieldError(useRecovery ? copy.recoveryRequired : copy.codeRequired);
      fieldRef.current?.focus();
      return;
    }
    const result = await verify.run(useRecovery ? { recoveryCode: entered } : { code: entered });
    if (result.ok) {
      const user = await replaceSession(result.data.session);
      navigate(nextPathFor(user), { replace: true });
      return;
    }
    if (result.error.code === 'MFA_INVALID_CODE') {
      setFieldError(useRecovery ? copy.invalidRecoveryCode : copy.invalidCode);
      fieldRef.current?.focus();
    } else if (result.error.code === 'MFA_NOT_ENROLLED') {
      // Enrolment was reset on the server: /me now sends the admin to set it up again.
      try { await refreshUser(); } catch { /* the banner explains */ }
    }
  };

  const showBanner = Boolean(verify.error && verify.error.code !== 'MFA_INVALID_CODE');
  const notConfigured = verify.failure === MFA_FAILURES.NOT_CONFIGURED;

  return (
    <AuthLayout offline={!online} headerAction={<SignOutButton />}>
      <header className="mb-6">
        <h1 className="text-page-title text-ink-900">{copy.verifyTitle}</h1>
        <p className="mt-2 text-body text-ink-muted">{useRecovery ? copy.recoveryHint : copy.verifySubtitle}</p>
      </header>

      {showBanner && (
        <div className="mb-5">
          <AlertBanner type="danger" title={copy.errorTitle} message={verify.message({ recovery: useRecovery })} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {useRecovery ? (
          <TextField
            ref={fieldRef}
            id="mfa-recovery-code"
            name="recovery_code"
            label={copy.recoveryLabel}
            placeholder={copy.recoveryPlaceholder}
            value={recoveryCode}
            onChange={(event) => setRecoveryCode(event.target.value)}
            error={fieldError}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="tabular-nums"
          />
        ) : (
          <OneTimeCodeField ref={fieldRef} id="mfa-verify-code" value={code} onValueChange={setCode} error={fieldError} />
        )}

        <SubmitButton pending={verify.pending} pendingLabel={copy.verifying} retryIn={verify.retryIn} disabled={!online || notConfigured}>
          {copy.verify}
        </SubmitButton>
      </form>

      <button type="button" onClick={switchMethod} className="mt-5 text-control text-brand underline-offset-4 hover:underline">
        {useRecovery ? copy.useAuthenticator : copy.useRecoveryCode}
      </button>
    </AuthLayout>
  );
}
