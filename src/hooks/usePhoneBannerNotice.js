import { useCallback, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getPhonePrompt } from '../lib/authState';
import { notStartedPrompt } from '../lib/subscription';
import { BANNER_SEVERITY } from '../lib/shellBanners';

const DISMISS_KEY = 'maziwa_phone_banner_dismissed';

function wasDismissed() {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * The phone banner's notice: `{ severity, prompt: 'add' | 'verify', dismiss }` for signed-in
 * users whose account has no verified phone (account_flags, AUTH_API_CONTRACT §2.2), or null.
 * Dismissing hides it until the next app session, so it reminds without nagging on every page.
 * Never in the demo; and while the farm is NOT_STARTED the owner is sent to verify by the
 * subscription banner instead.
 */
export function usePhoneBannerNotice() {
  const { currentUser } = useAuth();
  const [dismissed, setDismissed] = useState(wasDismissed);
  const prompt = getPhonePrompt(currentUser);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Storage blocked: it shows again on the next page load.
    }
  }, []);

  if (currentUser?.is_demo === true || !prompt || dismissed || notStartedPrompt(currentUser) === 'verify_phone') return null;
  return { severity: BANNER_SEVERITY.INFO, prompt, dismiss };
}
