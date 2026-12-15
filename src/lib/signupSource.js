/**
 * Where a new farm came from: the first public visit's campaign tags, the site that linked to
 * it and the page it landed on. Saved on this device at the first visit (first touch wins for
 * 90 days) and sent once, with registration, as `signup_source`. Holds no personal data.
 */
const STORAGE_KEY = 'maziwa_signup_source';
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
const MAX_LENGTH = 200; // the backend keeps at most this many characters per field
const CAMPAIGN_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign'];

const clip = (value) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, MAX_LENGTH) : undefined);

const hostOf = (href) => {
  try {
    return new URL(href).hostname;
  } catch {
    return '';
  }
};

/** The signup source a visit to `href` from `referrer` describes. */
export function describeVisit(href, referrer = '') {
  const url = new URL(href);
  const referrerHost = hostOf(referrer);
  const source = {
    ...Object.fromEntries(CAMPAIGN_FIELDS.map((field) => [field, clip(url.searchParams.get(field))])),
    referrer_host: referrerHost && referrerHost !== url.hostname ? clip(referrerHost) : undefined,
    landing_path: clip(url.pathname),
  };
  return Object.fromEntries(Object.entries(source).filter(([, value]) => value !== undefined));
}

const read = (storage) => {
  try {
    return JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
};

/** The saved signup source, or undefined when there is none or it is older than 90 days. */
export function readSignupSource({ storage = globalThis.localStorage, now = Date.now() } = {}) {
  const saved = read(storage);
  if (!saved?.source || typeof saved.savedAt !== 'number' || now - saved.savedAt > MAX_AGE_MS) return undefined;
  return saved.source;
}

/**
 * Saves this visit as the signup source, unless one under 90 days old is already saved.
 * Blocked storage (private mode) saves nothing.
 */
export function captureSignupSource({
  href = globalThis.location?.href,
  referrer = globalThis.document?.referrer,
  storage = globalThis.localStorage,
  now = Date.now(),
} = {}) {
  if (!href || readSignupSource({ storage, now })) return;
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify({ savedAt: now, source: describeVisit(href, referrer) }));
  } catch {
    // Private mode or blocked storage.
  }
}

/** A registration payload with the saved signup source added, when there is one. */
export const withSignupSource = (payload, options) => {
  const source = readSignupSource(options);
  return source ? { ...payload, signup_source: source } : payload;
};
