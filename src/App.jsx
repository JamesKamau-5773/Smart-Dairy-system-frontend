import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { hasPageAccess } from './lib/roles';
import { getDefaultLandingPath } from './lib/landingPath';
import { AUTH_STATES, getAuthState, getGateRoute } from './lib/authState';
import { can, CAPABILITY } from './lib/capabilities';
import { canPayForFarm } from './lib/subscription';
import { subscriptionCopy } from './i18n/subscription';
import { canInviteCooperativeMembers } from './lib/cooperativeAccess';
import { SHARED_STATEMENT_PREFIX } from './lib/sharedStatementRoute';
import { useLocale } from './i18n/useLocale';
import { authCopy } from './i18n/auth';
import { isPlatformAdmin, platformRoute } from './lib/platformSession';
import PlatformRefusalRedirect from './components/auth/PlatformRefusalRedirect';
import PlatformSessionWatcher from './components/auth/PlatformSessionWatcher';
import ConfirmedSessionGate from './components/auth/ConfirmedSessionGate';

// Import the StaffProvider to fix the useStaff context error
import { StaffProvider } from './providers/StaffProvider';
import PageSkeleton from './components/ui/PageSkeleton';
import ErrorBoundary from './components/errors/ErrorBoundary';
import NotFound from './pages/NotFound';
import NoPageAccess from './components/ui/NoPageAccess';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';

// Route-loaded pages
const LoginPage = lazy(() => import('./pages/auth/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage.jsx'));
const ClaimAccountPage = lazy(() => import('./pages/auth/ClaimAccountPage.jsx'));
const RequiredPasswordResetPage = lazy(() => import('./pages/auth/RequiredPasswordResetPage.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage.jsx'));
const VerifyPhonePage = lazy(() => import('./pages/auth/VerifyPhonePage.jsx'));
const VerifyEmailPage = lazy(() => import('./pages/auth/VerifyEmailPage.jsx'));
const GoogleCompletePage = lazy(() => import('./pages/auth/GoogleCompletePage.jsx'));
const DemoStartPage = lazy(() => import('./pages/auth/DemoStartPage.jsx'));
const MfaEnrolPage = lazy(() => import('./pages/auth/MfaEnrolPage.jsx'));
const MfaVerifyPage = lazy(() => import('./pages/auth/MfaVerifyPage.jsx'));
const PlatformHomePage = lazy(() => import('./pages/platform/PlatformHomePage.jsx'));
const CooperativeAdminOnboardingPage = lazy(() => import('./pages/auth/CooperativeAdminOnboardingPage.jsx'));
const CustomerPortal = lazy(() => import('./pages/external/CustomerPortal.jsx'));
const CommandCenter = lazy(() => import('./pages/CommandCenter.jsx'));
const MemberDashboard = lazy(() => import('./pages/MemberDashboard.jsx'));
const YieldLog = lazy(() => import('./pages/operations/productionLog.jsx'));
const SafetyDashboard = lazy(() => import('./pages/operations/SafetyDashboard.jsx'));
const MedicalRecords = lazy(() => import('./pages/operations/MedicalRecords.jsx'));

// NEW: Added the Milk Drop Reports lazy import
const MilkDropReports = lazy(() => import('./pages/operations/MilkDropReports.jsx'));

const ClerkEntry = lazy(() => import('./pages/operations/ClerkEntry.jsx'));
const HerdsmanView = lazy(() => import('./pages/operations/HerdsmanView.jsx'));
const HerdRegistry = lazy(() => import('./pages/operations/HerdRegistry.jsx'));
const MilkLab = lazy(() => import('./pages/operations/MilkLab.jsx'));
const BreedingHub = lazy(() => import('./pages/operations/BreedingHub.jsx'));
const AnimalPassport = lazy(() => import('./pages/operations/AnimalRecord.jsx'));
const MilkHistory = lazy(() => import('./pages/operations/MilkHistory.jsx'));
const FeedFormulation = lazy(() => import('./pages/inventory/FeedFormulation.jsx'));
const MilkInventoryReport = lazy(() => import('./pages/operations/MilkInventoryReport.jsx'));
const OperationsReportsPage = lazy(() => import('./pages/operations/OperationsReportsPage.jsx'));
const MilkUsage = lazy(() => import('./pages/operations/MilkUsage.jsx'));
const DairyUnitEconomicsReport = lazy(() => import('./pages/finance/DairyUnitEconomicsReport.jsx'));
const AnimalEconomicsReport = lazy(() => import('./pages/finance/AnimalEconomicsReport.jsx'));
const CustomersPage = lazy(() => import('./pages/operations/Customers.jsx'));
const NutritionDashboard = lazy(() => import('./pages/nutrition/NutritionDashboard.jsx'));
const TodayFeedingPage = lazy(() => import('./pages/nutrition/TodayFeedingPage.jsx'));
// UPDATED: Pointing to the new correct location in the nutrition folder
const UnitConversions = lazy(() => import('./pages/nutrition/UnitConversions.jsx'));
const FarmSettings = lazy(() => import('./pages/settings/FarmSettings.jsx'));
const SubscriptionSettings = lazy(() => import('./pages/settings/SubscriptionSettings.jsx'));
const DailyRoutinePlanner = lazy(() => import('./pages/operations/DailyRoutinePlanner.jsx'));
const FinancialLedger = lazy(() => import('./pages/finance/FinancialLedger.jsx'));
const InventoryRegistry = lazy(() => import('./pages/inventory/InventoryRegistry.jsx'));
const BuyersList = lazy(() => import('./pages/finance/BuyersList.jsx'));
const CustomerProfile = lazy(() => import('./pages/finance/CustomerProfile.jsx'));
const ProfilePage = lazy(() => import('./pages/account/ProfilePage.jsx'));
const StaffRegistry = lazy(() => import('./pages/hr/StaffRegistry.jsx'));
const Payroll = lazy(() => import('./pages/hr/Payroll.jsx'));

/**
 * PROTECTED ROUTE GATEKEEPER
 * Ensures the 'X-Tenant-ID' context is valid before mounting.
 */
export const ProtectedRoute = ({ children }) => {
  const { currentUser, isLoading } = useAuth();

  if (isLoading) return <PublicRouteFallback label="Verifying access…" />;

  if (!currentUser) return <Navigate to="/login" replace />;
  const gateRoute = getGateRoute(currentUser);
  if (gateRoute) return <Navigate to={gateRoute} replace />;
  // The farm app shell is never shown to the platform admin (the backend refuses farm routes).
  if (isPlatformAdmin(currentUser)) return <Navigate to={platformRoute(currentUser)} replace />;

  return children;
};

// Inside the app shell: a page-shaped skeleton in the content area.
const RouteLoadingFallback = ({ label = 'Loading page…' }) => <PageSkeleton label={label} />;
// Outside the shell (sign-in, verification, shared statements): a full-screen form card.
function PublicRouteFallback({ label = 'Loading…' }) {
  return <PageSkeleton variant="card" label={label} />;
}

const renderLazyPage = (Page, label) => (
  <Suspense fallback={<RouteLoadingFallback label={label} />}>
    <Page />
  </Suspense>
);

// Screens outside the app shell get their own error boundary (the shell has one for its
// pages), reset when the address changes, so a crash on sign-in can be retried in place.
function PublicPageBoundary({ children }) {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
}

const renderPublicPage = (Page, label) => (
  <PublicPageBoundary>
    <Suspense fallback={<PublicRouteFallback label={label} />}>
      <Page />
    </Suspense>
  </PublicPageBoundary>
);

const getDefaultRoute = (user) => {
  return getDefaultLandingPath(user);
};

export const RequiredPasswordResetRoute = ({ children }) => {
  const { currentUser, isLoading } = useAuth();

  if (isLoading) return <PublicRouteFallback label="Checking password status…" />;
  if (!currentUser) return <Navigate to="/login" replace />;
  if (getAuthState(currentUser) !== AUTH_STATES.PASSWORD_RESET_REQUIRED) return <Navigate to={getDefaultRoute(currentUser)} replace />;

  return children;
};

// Open to any signed-in user: the Google sign-in gate sends people here, and the
// dashboard banner lets everyone else add or verify a phone. A required password
// reset still comes first.
export const PhoneVerificationRoute = ({ children }) => {
  const { currentUser, isLoading } = useAuth();

  if (isLoading) return <PublicRouteFallback label="Checking your account…" />;
  if (!currentUser) return <Navigate to="/login" replace />;
  if (getAuthState(currentUser) === AUTH_STATES.PASSWORD_RESET_REQUIRED) return <Navigate to="/reset-required-password" replace />;

  return children;
};

/**
 * Lets the route through when the backend lists the capability `allow` checks (capabilities.md).
 * Anyone else sees the no-access page with a way to their own landing page. Routes guarded by a
 * page are gated by DashboardLayout's PageAccessGate (`page_access`), never by role.
 */
export const CapabilityRoute = ({ children, allow }) => {
  const { currentUser, isLoading } = useAuth();

  if (isLoading) {
    return <RouteLoadingFallback label="Checking access…" />;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (!allow(currentUser)) {
    return <NoPageAccess allowedPath={getDefaultRoute(currentUser)} />;
  }

  return children;
};

/**
 * Screens only the platform admin may open (two-factor and the platform area). The backend's
 * `is_platform_admin` decides, read from /me in this page load (never from storage alone);
 * everyone else goes to their own landing page.
 */
export const PlatformAdminRoute = ({ children }) => {
  const { currentUser, isLoading, sessionConfirmed } = useAuth();

  if (isLoading) return <PublicRouteFallback label={authCopy.common.working} />;
  if (!currentUser) return <Navigate to="/login" replace />;
  if (!sessionConfirmed) return <ConfirmedSessionGate variant="card" />;
  if (!isPlatformAdmin(currentUser)) return <Navigate to={getDefaultRoute(currentUser)} replace />;

  return children;
};

const CommandCenterRoute = ({ children }) => {
  const { currentUser, isLoading } = useAuth();

  if (isLoading) {
    return <RouteLoadingFallback label="Checking dashboard access…" />;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // The dashboard page (`page_access`); anyone else goes to their own landing page.
  if (!hasPageAccess(currentUser, 'dashboard')) {
    return <Navigate to={getDefaultRoute(currentUser)} replace />;
  }

  return children;
};

export const RoleLandingRedirect = () => {
  const { currentUser, isLoading } = useAuth();

  if (isLoading) {
    return <RouteLoadingFallback label="Preparing workspace…" />;
  }

  return <Navigate to={getDefaultRoute(currentUser)} replace />;
};

/**
 * An address the app doesn't have: say so. Signed in, inside the app shell with a way back to
 * the user's dashboard; signed out, a public page with a way to log in.
 */
export const NotFoundRoute = () => {
  const { currentUser, isLoading } = useAuth();
  if (isLoading) return <PublicRouteFallback label="Loading…" />;
  if (!currentUser) {
    return <PublicPageBoundary><NotFound variant="public" /></PublicPageBoundary>;
  }
  return (
    <ProtectedRoute>
      <DashboardLayout><NotFound homePath={getDefaultRoute(currentUser)} /></DashboardLayout>
    </ProtectedRoute>
  );
};

export default function App() {
  // Remounting the routes when the language changes re-reads every page's text in the new
  // language without each page subscribing. Server data stays cached; only screen state resets.
  const { locale } = useLocale();
  return (
    <BrowserRouter>
      {/* Wrap all routes with StaffProvider.
        Now any page, including Payroll and StaffRegistry, can call useStaff() without crashing.
      */}
      <StaffProvider>
        <PlatformRefusalRedirect />
        <PlatformSessionWatcher />
        <Routes key={locale}>
          <Route path="/register" element={renderPublicPage(RegisterPage, 'Loading registration…')} />
          <Route path="/login" element={renderPublicPage(LoginPage, 'Loading login…')} />
          <Route path="/demo" element={renderPublicPage(DemoStartPage, 'Starting the demo…')} />
          <Route path="/claim-account" element={renderPublicPage(ClaimAccountPage, 'Loading claim account…')} />
          <Route path="/forgot-password" element={renderPublicPage(ForgotPasswordPage, 'Loading password reset…')} />
          <Route path="/reset-password" element={renderPublicPage(ResetPasswordPage, 'Loading password reset…')} />
          <Route path="/verify-email" element={renderPublicPage(VerifyEmailPage, 'Loading email verification…')} />
          <Route path="/auth/google/complete" element={renderPublicPage(GoogleCompletePage, 'Signing you in…')} />
          <Route
            path="/verify-phone"
            element={(
              <PhoneVerificationRoute>
                {renderPublicPage(VerifyPhonePage, 'Loading phone verification…')}
              </PhoneVerificationRoute>
            )}
          />
          <Route
            path="/reset-required-password"
            element={(
              <RequiredPasswordResetRoute>
                {renderPublicPage(RequiredPasswordResetPage, 'Loading password setup…')}
              </RequiredPasswordResetRoute>
            )}
          />
          <Route path={`${SHARED_STATEMENT_PREFIX}:token`} element={renderPublicPage(CustomerPortal, 'Loading statement…')} />
          {/* The platform admin's two-factor steps; /me (lib/platformSession.js) picks which one. */}
          <Route
            path="/platform/two-factor/setup"
            element={<PlatformAdminRoute>{renderPublicPage(MfaEnrolPage, authCopy.common.working)}</PlatformAdminRoute>}
          />
          <Route
            path="/platform/two-factor"
            element={<PlatformAdminRoute>{renderPublicPage(MfaVerifyPage, authCopy.common.working)}</PlatformAdminRoute>}
          />
          <Route
            path="/platform"
            element={<PlatformAdminRoute>{renderPublicPage(PlatformHomePage, authCopy.common.working)}</PlatformAdminRoute>}
          />
          {/* The app shell is a pathless layout, so an unknown address falls through to the
              top-level not-found route below instead of being silently redirected. */}
          <Route element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }>
            <Route index element={<RoleLandingRedirect />} />
            {/* Public "/" is the static landing page (index.html); /app is the SPA's entry point. */}
            <Route path="app" element={<RoleLandingRedirect />} />
            {/* Everyone's own profile: details, staff record and password (no page access needed). */}
            <Route path="profile" element={renderLazyPage(ProfilePage, 'Loading your profile…')} />

            {/* Role-based landing areas */}
            <Route
              path="cooperative-admin/members"
              element={(
                // Cooperative member management requires a confirmed session and the cooperative
                // member-invite capability.
                <ConfirmedSessionGate>
                  <CapabilityRoute allow={canInviteCooperativeMembers}>
                    {renderLazyPage(CooperativeAdminOnboardingPage, 'Loading member onboarding…')}
                  </CapabilityRoute>
                </ConfirmedSessionGate>
              )}
            />
            <Route path="cooperative-admin" element={<Navigate to="/cooperative-admin/members" replace />} />
            <Route
              path="member/dashboard"
              element={(
                <CapabilityRoute allow={(user) => can(user, CAPABILITY.MEMBER_DASHBOARD_VIEW)}>
                  {renderLazyPage(MemberDashboard, 'Loading member dashboard…')}
                </CapabilityRoute>
              )}
            />

            {/* Main Telemetry */}
            <Route
              path="dashboard"
              element={(
                <CommandCenterRoute>
                  {renderLazyPage(CommandCenter, 'Loading dashboard…')}
                </CommandCenterRoute>
              )}
            />

            {/* Production & Biology */}
            <Route path="operations/yield" element={renderLazyPage(YieldLog, 'Loading yield log…')} />
            <Route path="operations/milk-usage" element={renderLazyPage(MilkUsage, 'Loading milk usage…')} />
            <Route path="operations/herd" element={renderLazyPage(HerdRegistry, 'Loading herd registry…')} />
            <Route path="operations/breeding" element={renderLazyPage(BreedingHub, 'Loading breeding hub…')} />
            <Route path="operations/clerk" element={renderLazyPage(ClerkEntry, 'Loading clerk entry…')} />

            {/* NEW: Added the Milk Drop Reports route */}
            <Route path="operations/milk-drop-reports" element={renderLazyPage(MilkDropReports, 'Loading milk drop reports…')} />

            <Route path="tasks" element={renderLazyPage(HerdsmanView, 'Loading herdsman view…')} />
            <Route path="operations/herdsman" element={renderLazyPage(HerdsmanView, 'Loading herdsman view…')} />
            <Route path="operations/lab" element={renderLazyPage(MilkLab, 'Loading milk feeding planner…')} />
            <Route path="operations/nutrition" element={renderLazyPage(NutritionDashboard, 'Loading feed planner…')} />
            <Route path="feed-nutrition" element={renderLazyPage(NutritionDashboard, 'Loading feed planner…')} />
            {/* Page access `feeding` (or `feed`); DashboardLayout's page gate enforces it. */}
            <Route path="feeding" element={renderLazyPage(TodayFeedingPage, 'Loading today’s feeding…')} />

            {/* UPDATED: Unit Helpers moved to operations layer to match sidebar UX */}
            <Route
              path="operations/unit-conversions"
              element={(
                <CapabilityRoute allow={(user) => can(user, CAPABILITY.UNITS_LIST)}>
                  {renderLazyPage(UnitConversions, 'Loading unit helpers…')}
                </CapabilityRoute>
              )}
            />
            {/* The farm's own settings (milking sessions): farm.settings.update. */}
            <Route
              path="settings/farm"
              element={(
                <CapabilityRoute allow={(user) => can(user, CAPABILITY.FARM_SETTINGS_UPDATE)}>
                  {renderLazyPage(FarmSettings, 'Loading farm settings…')}
                </CapabilityRoute>
              )}
            />
            {/* The farm's subscription and how to pay: subscription.pay. */}
            <Route
              path="settings/subscription"
              element={(
                <CapabilityRoute allow={canPayForFarm}>
                  {renderLazyPage(SubscriptionSettings, subscriptionCopy.loading)}
                </CapabilityRoute>
              )}
            />
            {/* Redirect to catch any legacy links pointing to settings */}
            <Route path="settings/unit-conversions" element={<Navigate to="/operations/unit-conversions" replace />} />

            <Route path="operations/routine" element={renderLazyPage(DailyRoutinePlanner, 'Loading routine planner…')} />
            <Route
              path="operations/safety"
              element={renderLazyPage(SafetyDashboard, 'Loading safety dashboard…')}
            />
            <Route path="operations/records" element={renderLazyPage(MedicalRecords, 'Loading medical records…')} />
            <Route path="operations/animal/:id/milk-history" element={renderLazyPage(MilkHistory, 'Loading milk history…')} />
            <Route path="operations/animal/:id" element={renderLazyPage(AnimalPassport, 'Loading animal record…')} />

            {/* Reports */}
            <Route
              path="operations/reports"
              element={renderLazyPage(OperationsReportsPage, 'Loading reporting dashboard…')}
            />
            <Route
              path="operations/reports/milk-inventory"
              element={renderLazyPage(MilkInventoryReport, 'Loading milk inventory report…')}
            />
            <Route
              path="finance/reports/dairy-unit-economics"
              element={renderLazyPage(DairyUnitEconomicsReport, 'Loading dairy unit economics report…')}
            />
            <Route
              path="finance/reports/animal-economics"
              element={renderLazyPage(AnimalEconomicsReport, 'Loading cow profitability...')}
            />

            {/* Capital & Inventory */}
            <Route
              path="finance/ledger"
              element={renderLazyPage(FinancialLedger, 'Loading financial ledger…')}
            />
            <Route
              path="operations/inventory"
              element={renderLazyPage(InventoryRegistry, 'Loading inventory…')}
            />
            <Route
              path="operations/feed-formulation"
              element={renderLazyPage(FeedFormulation, 'Loading feed mixing planner…')}
            />
            <Route
              path="feed-nutrition/mix"
              element={renderLazyPage(FeedFormulation, 'Loading feed mixing planner…')}
            />
            <Route path="operations/schedule-planner" element={<Navigate to="/operations/routine" replace />} />

            <Route
              path="finance/buyers"
              element={renderLazyPage(BuyersList, 'Loading buyers…')}
            />
            <Route
              path="finance/customers/:customerId"
              element={renderLazyPage(CustomerProfile, 'Loading customer profile…')}
            />
            <Route path="operations/buyers" element={<Navigate to="/finance/buyers" replace />} />
            <Route path="operations/buyers/registry" element={<Navigate to="/finance/buyers" replace />} />
            <Route
              path="operations/customers"
              element={renderLazyPage(CustomersPage, 'Loading customer management...')}
            />

            {/* Human Resources */}
            <Route
              path="hr/staff"
              element={renderLazyPage(StaffRegistry, 'Loading staff registry…')}
            />
            <Route
              path="hr/payroll"
              element={renderLazyPage(Payroll, 'Loading payroll…')}
            />

          </Route>
          <Route path="*" element={<NotFoundRoute />} />
        </Routes>
      </StaffProvider>
    </BrowserRouter>
  );
}
