import { isPlatformAdmin, PLATFORM_ROUTES, PLATFORM_STEPS } from './platformSession';
import { hasPageAccess } from './roles';
import { getFirstAllowedPath } from './pageRoutes';
import { can, CAPABILITY } from './capabilities';

// Where a signed-in user lands, from what the backend says they may open (never their role):
// the dashboard page, else the member dashboard (`member_dashboard.view`), else the first page
// they have, else their own profile (open to everyone, e.g. a CUSTOMER with no pages).
export const getDefaultLandingPath = (user) => {
  // The platform admin never lands on farm pages.
  if (isPlatformAdmin(user)) return PLATFORM_ROUTES[PLATFORM_STEPS.READY];
  if (hasPageAccess(user, 'dashboard')) return '/dashboard';
  if (can(user, CAPABILITY.MEMBER_DASHBOARD_VIEW)) return '/member/dashboard';
  return getFirstAllowedPath(user) ?? '/profile';
};
