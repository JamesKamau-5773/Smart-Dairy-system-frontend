// "Later" on the name prompt (BR-033) holds until the next sign-in: it is remembered for this
// session only, keyed by the account and the session's expiry (every sign-in answer starts a new
// session with its own `session_expires_at`). Nothing personal is stored.

const STORAGE_KEY = 'jivu_name_prompt_later';

const sessionKey = (user) => (user?.id != null ? `${user.id}|${user.session_expires_at ?? ''}` : null);

export function isNamePromptPostponed(user) {
  try {
    return sessionKey(user) !== null && globalThis.localStorage?.getItem(STORAGE_KEY) === sessionKey(user);
  } catch {
    return false;
  }
}

export function postponeNamePrompt(user) {
  const key = sessionKey(user);
  if (key === null) return;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, key);
  } catch {
    // Blocked storage: "Later" lasts until the page is closed (the sheet's own state).
  }
}
