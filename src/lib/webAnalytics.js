/**
 * Vercel Web Analytics and Speed Insights, for the public pages (src/site/landing.js) and the app
 * (src/main.jsx). Page views and Core Web Vitals go to this deployment's own /_vercel/ paths
 * (same origin, so the Content-Security-Policy needs no change); nothing loads in `vite` dev.
 *
 * Every URL is made anonymous before it is sent: path segments that name a record or carry a
 * token become ":id", and of the query only the utm_* campaign tags are kept, so no farm, cow,
 * buyer or invitation token ever leaves the browser.
 */
import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';

// A number, a UUID, or a long opaque token (shared statement links, invitations).
const RECORD_SEGMENT = /^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[A-Za-z0-9_-]{20,})$/i;
const CAMPAIGN_PARAM = /^utm_[a-z]+$/;

/** The URL with record ids and tokens replaced by ":id", and only utm_* query parameters kept. */
export function anonymousUrl(href) {
  const url = new URL(href);
  url.pathname = url.pathname.split('/').map((segment) => (RECORD_SEGMENT.test(segment) ? ':id' : segment)).join('/');
  const campaign = [...url.searchParams].filter(([key]) => CAMPAIGN_PARAM.test(key));
  url.search = new URLSearchParams(campaign).toString();
  url.hash = '';
  return url.toString();
}

const anonymous = (event) => ({ ...event, url: anonymousUrl(event.url) });

/**
 * Starts page view and speed tracking in production builds.
 * @param {{ enabled?: boolean }} [options] `enabled` defaults to a production build; for tests.
 */
export function startWebAnalytics({ enabled = import.meta.env.PROD } = {}) {
  if (!enabled) return false;
  inject({ mode: 'production', beforeSend: anonymous });
  injectSpeedInsights({ beforeSend: anonymous });
  return true;
}
