// Where the platform admin (the one SUPER_ADMIN) belongs, read only from the backend's session
// fields (GET /api/auth/me and the login response; backend docs/platform-admin.md):
// `is_platform_admin`, `mfa_enrolled`, `mfa_verified`. They are all false for farm users.

export const PLATFORM_STEPS = Object.freeze({
  ENROL: 'enrol',
  VERIFY: 'verify',
  READY: 'ready',
});

export const PLATFORM_ROUTES = Object.freeze({
  [PLATFORM_STEPS.ENROL]: '/platform/two-factor/setup',
  [PLATFORM_STEPS.VERIFY]: '/platform/two-factor',
  [PLATFORM_STEPS.READY]: '/platform',
});

/** True only when the backend says this session belongs to the platform admin. */
export const isPlatformAdmin = (user) => user?.is_platform_admin === true;

/** 'enrol' | 'verify' | 'ready' for the platform admin; null for everyone else. */
export function platformStep(user) {
  if (!isPlatformAdmin(user)) return null;
  if (user.mfa_enrolled !== true) return PLATFORM_STEPS.ENROL;
  if (user.mfa_verified !== true) return PLATFORM_STEPS.VERIFY;
  return PLATFORM_STEPS.READY;
}

/** The screen the platform admin must be on now, or null for a farm user. */
export function platformRoute(user) {
  const step = platformStep(user);
  return step ? PLATFORM_ROUTES[step] : null;
}

/** The two-factor screen the platform admin must finish first, or null. */
export function platformGateRoute(user) {
  const step = platformStep(user);
  return step === PLATFORM_STEPS.ENROL || step === PLATFORM_STEPS.VERIFY ? PLATFORM_ROUTES[step] : null;
}
