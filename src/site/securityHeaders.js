/**
 * HTTP security headers for every response (public pages and the app), from config.js.
 * vercel.json is generated from these (scripts/vercel-config.js), and `vite preview` sends the
 * same headers, so local runs behave like production.
 *
 * Node only (node:crypto): used by vite.config.js, the scripts and tests, never by the app.
 */
import { createHash } from 'node:crypto';
import { CSP_REPORT_URI, MEDIA_ORIGINS } from './config.js';

/**
 * Report-only while the policy is checked against real traffic: violations are logged in the
 * browser console and nothing is blocked. To enforce, change this to 'Content-Security-Policy'
 * and run `npm run vercel-config`.
 */
export const CSP_HEADER = 'Content-Security-Policy-Report-Only';

/** The Reporting API group name the policy's report-to refers to (Reporting-Endpoints header). */
export const CSP_REPORT_GROUP = 'csp-endpoint';

/** A report URI must be an absolute https URL; '' means no reporting. */
const checkReportUri = (reportUri) => {
  if (reportUri && new URL(reportUri).protocol !== 'https:') {
    throw new Error(`CSP_REPORT_URI must be an https URL, not ${reportUri}`);
  }
  return reportUri;
};

/** Headers that don't depend on the environment. */
export const SECURITY_HEADERS = Object.freeze([
  // Two years, subdomains included. No `preload`: it is hard to undo.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  // No site may frame these pages (CSP frame-ancestors says the same; browsers ignore it in report-only mode).
  { key: 'X-Frame-Options', value: 'DENY' },
  // Google sign-in is a full-page redirect through the API, not a popup, so same-origin is safe.
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
]);

/**
 * sha256 sources for the executable inline <script>s in an HTML document (JSON-LD is data, not
 * script, so it needs none).
 */
export const inlineScriptHashes = (html) => [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)]
  .filter(([, attributes = '']) => !/\bsrc=/.test(attributes) && !/type="application\/ld\+json"/.test(attributes))
  .map(([, , body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`);

/**
 * The Content-Security-Policy for an environment.
 * @param {{ apiOrigin: string | null, scriptHashes?: string[], reportUri?: string }} options
 *   apiOrigin: the API this deployment calls (config.js ENVIRONMENTS).
 *   scriptHashes: from inlineScriptHashes(index.html).
 *   reportUri: where violation reports go (config.js CSP_REPORT_URI); '' for none.
 */
export function contentSecurityPolicy({ apiOrigin, scriptHashes = [], reportUri = CSP_REPORT_URI }) {
  const api = apiOrigin ? [apiOrigin] : [];
  const directives = {
    'default-src': ["'self'"],
    'script-src': ["'self'", ...scriptHashes],
    // Inline styles: the public pages inline their stylesheet and use style attributes;
    // react-hot-toast adds a <style> element.
    'style-src': ["'self'", "'unsafe-inline'"],
    // data: for small images Vite inlines; blob: for attachment and receipt previews.
    'img-src': ["'self'", 'data:', 'blob:', ...MEDIA_ORIGINS, ...api],
    'font-src': ["'self'"],
    'connect-src': ["'self'", ...api],
    // PDF previews (animal record) open a blob: URL in an iframe.
    'frame-src': ['blob:'],
    'worker-src': ["'self'"],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
    // Both forms: report-uri for browsers without the Reporting API, report-to for the rest.
    ...(checkReportUri(reportUri) && { 'report-uri': [reportUri], 'report-to': [CSP_REPORT_GROUP] }),
  };
  return Object.entries(directives).map(([name, sources]) => `${name} ${sources.join(' ')}`).join('; ');
}

/** Every header for one environment, as [{ key, value }]. */
export const headersFor = ({ apiOrigin, scriptHashes, reportUri = CSP_REPORT_URI }) => [
  ...SECURITY_HEADERS,
  { key: CSP_HEADER, value: contentSecurityPolicy({ apiOrigin, scriptHashes, reportUri }) },
  ...(checkReportUri(reportUri) ? [{ key: 'Reporting-Endpoints', value: `${CSP_REPORT_GROUP}="${reportUri}"` }] : []),
];
