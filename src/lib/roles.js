// The signed-in user's role, exactly as the backend reports it on the session (`role` from
// GET /api/auth/me and the login response; app/models/user.py `Role`). No other names count:
// a value the backend doesn't issue is no role at all.
//
// Nothing is shown or hidden by role: pages follow `page_access` and actions follow
// `capabilities` (lib/capabilities.js), both decided by the backend.

/** Every role the backend issues. */
export const BACKEND_ROLES = Object.freeze([
  'SUPER_ADMIN',
  'ADMIN',
  'FARMER',
  'FARM_ADMIN',
  'FARM_MANAGER',
  'FARM_SUPERVISOR',
  'FARM_HAND',
  'VETERINARY_DOCTOR',
  'CUSTOMER',
]);

/** The backend role on the session, or null when it is missing or not a backend role. */
export const normalizeRole = (user) => {
  const role = user?.role;
  return typeof role === 'string' && BACKEND_ROLES.includes(role) ? role : null;
};

// A broader page key that also grants narrower ones (backend page access rules).
// `feed` (planning, costs, recipes) includes `feeding` (daily feeding only).
// TODO(BR-041): a copy of the backend's PAGE_IMPLIES, until the backend sends it.
const PAGE_ACCESS_INCLUDES = Object.freeze({
  feed: ['feeding'],
});

// The pages the backend lets this user open (`page_access`, always a list on the session; `[]` is
// no pages). A session without a list opens nothing until /me answers.
export const hasPageAccess = (user, pageKey) => (
  Array.isArray(user?.page_access)
  && user.page_access.some((granted) => granted === pageKey || PAGE_ACCESS_INCLUDES[granted]?.includes(pageKey))
);
