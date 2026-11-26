// The shared statement page: a buyer opens it from a link the farm sends, with no login. It runs
// without the service worker (like preview builds), so a buyer's phone never keeps the farm app
// installed or cached for a one-off link. Plain JS: vite.config.js imports it too.

/** The route's path prefix; the token follows it. */
export const SHARED_STATEMENT_PREFIX = '/shared/statement/';

/** True for a shared statement address. */
export const isSharedStatementPath = (pathname) => typeof pathname === 'string' && pathname.startsWith(SHARED_STATEMENT_PREFIX);
