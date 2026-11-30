import localforage from 'localforage';

const SESSION_KEY = 'jivu_user';
const durableSessionStore = localforage.createInstance({
  name: 'jivu',
  storeName: 'authenticated_session',
});

// A session authenticates either with a bearer token (password login) or with the
// HttpOnly cookie alone (Google sign-in), which never exposes a token to scripts.
function isValidSession(session) {
  if (!session || typeof session !== 'object') return false;
  if (typeof session.token === 'string' && session.token.trim().length > 0) return true;
  return session.cookie_session === true && session.id != null;
}

export async function loadSession() {
  const activeSession = sessionStorage.getItem(SESSION_KEY);
  if (activeSession) {
    try {
      const parsed = JSON.parse(activeSession);
      return isValidSession(parsed) ? parsed : null;
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
  }

  const durableSession = await durableSessionStore.getItem(SESSION_KEY);
  if (isValidSession(durableSession)) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(durableSession));
    return durableSession;
  }

  if (durableSession) {
    await durableSessionStore.removeItem(SESSION_KEY);
  }
  return null;
}

export async function saveSession(session) {
  const normalizedSession = isValidSession(session) ? session : null;
  if (!normalizedSession) {
    throw new Error('Authentication response is missing an access token.');
  }

  sessionStorage.setItem(SESSION_KEY, JSON.stringify(normalizedSession));
  if (normalizedSession.is_platform_admin === true) {
    // The platform admin's session lasts 30 minutes and has no offline use: keep it in this tab
    // only, never in the durable store that survives closing the browser.
    await durableSessionStore.removeItem(SESSION_KEY);
  } else {
    await durableSessionStore.setItem(SESSION_KEY, normalizedSession);
  }
  return normalizedSession;
}

export async function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
  await durableSessionStore.removeItem(SESSION_KEY);
}

export function readActiveSession() {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}