import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import AlertBanner from '../../components/ui/AlertBanner';
import AuthLayout from '../../components/auth/AuthLayout';
import SubmitButton from '../../components/auth/SubmitButton';
import OneTimeCodeField from '../../components/auth/mfa/OneTimeCodeField';
import RecoveryCodesPanel from '../../components/auth/mfa/RecoveryCodesPanel';
import SignOutButton from '../../components/auth/mfa/SignOutButton';
import TotpSetupCard from '../../components/auth/mfa/TotpSetupCard';
import { useMfaAction } from '../../hooks/useMfaAction';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { authApi } from '../../lib/backendApi';
import { getGateRoute } from '../../lib/authState';
import { getDefaultLandingPath } from '../../lib/landingPath';
import { MFA_FAILURES } from '../../lib/mfaErrors';
import { PLATFORM_ROUTES, PLATFORM_STEPS, platformStep } from '../../lib/platformSession';
import { authCopy } from '../../i18n/auth';

const { mfa: copy } = authCopy;
const nextPathFor = (user) => getGateRoute(user) ?? getDefaultLandingPath(user);

/**
 * Two-factor enrolment for the platform admin: scan the QR code, confirm with a code, then save
 * the 10 recovery codes (shown once) before going on. Shown while /me says `mfa_enrolled: false`.
 */
export default function MfaEnrolPage() {
  const { currentUser, adoptSession, refreshUser } = useAuth();
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [nextUser, setNextUser] = useState(null);
  const start = useMfaAction(authApi.mfaStartEnrolment);
  const confirm = useMfaAction(authApi.mfaConfirmEnrolment);
  const codeRef = useRef(null);
  const { run: runStart } = start;

  // Someone else finished enrolment meanwhile (another tab): /me decides where to go.
  const followServer = useCallback(async () => {
    try {
      const user = await refreshUser();
      navigate(nextPathFor(user), { replace: true });
    } catch {
      // Stay; the error banner already says what happened.
    }
  }, [refreshUser, navigate]);

  const begin = useCallback(async () => {
    const result = await runStart();
    if (result.ok) {
      setSetup(result.data);
      return;
    }
    if (result.error && result.error.code === 'MFA_ALREADY_ENROLLED') followServer();
  }, [runStart, followServer]);

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    begin();
  }, [begin]);

  // Until the recovery codes are on screen, /me decides whether this screen applies.
  if (!recoveryCodes) {
    const step = platformStep(currentUser);
    if (step === PLATFORM_STEPS.VERIFY) return <Navigate to={PLATFORM_ROUTES[PLATFORM_STEPS.VERIFY]} replace />;
    if (step === PLATFORM_STEPS.READY) return <Navigate to={nextPathFor(currentUser)} replace />;
  }

  const handleConfirm = async (event) => {
    event.preventDefault();
    setCodeError('');
    if (code.length !== 6) {
      setCodeError(copy.codeRequired);
      codeRef.current?.focus();
      return;
    }
    const result = await confirm.run(code);
    if (result.ok) {
      // The codes first, so this screen keeps showing them once the new session says "verified".
      setRecoveryCodes(result.data.recoveryCodes);
      setNextUser(await adoptSession(result.data.session));
      return;
    }
    if (result.error.code === 'MFA_ENROLLMENT_NOT_STARTED') {
      setSetup(null);
      setCode('');
      begin();
    } else if (result.error.code === 'MFA_ALREADY_ENROLLED') {
      followServer();
    } else if (result.error.code === 'MFA_INVALID_CODE') {
      setCodeError(copy.invalidCode);
      codeRef.current?.focus();
    }
  };

  // A wrong code is shown next to the field; anything else in the banner.
  const showBanner = Boolean(start.error || (confirm.error && confirm.error.code !== 'MFA_INVALID_CODE'));
  const bannerMessage = confirm.error ? confirm.message() : (start.message() || copy.startFailed);
  const notConfigured = [start.failure, confirm.failure].includes(MFA_FAILURES.NOT_CONFIGURED);

  return (
    <AuthLayout offline={!online} headerAction={<SignOutButton />}>
      <header className="mb-6">
        <h1 className="text-page-title text-ink-900">{recoveryCodes ? copy.recoveryTitle : copy.setupTitle}</h1>
        <p className="mt-2 text-body text-ink-muted">{recoveryCodes ? copy.recoverySubtitle : copy.setupSubtitle}</p>
      </header>

      {showBanner && (
        <div className="mb-5">
          <AlertBanner type="danger" title={copy.errorTitle} message={bannerMessage} onRetry={start.error && !notConfigured ? () => begin() : undefined} />
        </div>
      )}

      {recoveryCodes ? (
        <RecoveryCodesPanel codes={recoveryCodes} onContinue={() => navigate(nextPathFor(nextUser ?? currentUser), { replace: true })} pending={!nextUser} />
      ) : setup ? (
        <form onSubmit={handleConfirm} noValidate className="space-y-5">
          <TotpSetupCard otpauthUri={setup.otpauth_uri} secret={setup.secret} />
          <p className="text-body text-ink">{copy.codeStep}</p>
          <OneTimeCodeField ref={codeRef} id="mfa-enrol-code" value={code} onValueChange={setCode} error={codeError} />
          <SubmitButton pending={confirm.pending} pendingLabel={copy.confirming} retryIn={confirm.retryIn} disabled={!online || notConfigured}>
            {copy.confirm}
          </SubmitButton>
        </form>
      ) : !start.error && (
        <p role="status" className="flex items-center gap-2 text-body text-ink-muted">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" /> {copy.preparing}
        </p>
      )}
    </AuthLayout>
  );
}
