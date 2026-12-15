import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import BrandLogo from '../../components/brand/BrandLogo';
import SignOutButton from '../../components/auth/mfa/SignOutButton';
import { PLATFORM_STEPS, platformRoute, platformStep } from '../../lib/platformSession';
import { adminCopy } from '../../i18n/admin';
import PaymentClaimsQueue from '../../components/platform/PaymentClaimsQueue';

const { platform: copy } = adminCopy;

/**
 * Where the platform admin lands after two-factor: the M-Pesa payments farms entered, to confirm.
 * The rest of the platform admin area will be a separate app. No farm navigation, no farm data.
 */
export default function PlatformHomePage() {
  const { currentUser } = useAuth();
  if (platformStep(currentUser) !== PLATFORM_STEPS.READY) return <Navigate to={platformRoute(currentUser) ?? '/login'} replace />;

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-4">
        <BrandLogo variant="horizontal" size={34} decorative />
        <SignOutButton />
      </header>
      <main className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-10">
        <section aria-labelledby="platform-title" className="card-machined p-6 sm:p-8">
          <h1 id="platform-title" className="text-page-title text-ink-900">{copy.title}</h1>
          <p className="mt-2 text-body text-ink-muted">{copy.body}</p>
          {currentUser?.name && <p className="mt-6 text-meta text-ink-muted">{copy.signedInAs(currentUser.name)}</p>}
        </section>
        <PaymentClaimsQueue />
      </main>
    </div>
  );
}
