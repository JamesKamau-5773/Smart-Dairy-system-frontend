import { useDemoSession } from './useDemoSession';
import { BANNER_SEVERITY } from '../lib/shellBanners';

/** The demo banner's notice (the backend says `is_demo: true`), or null outside the demo. */
export function useDemoBannerNotice() {
  const { isDemo, expiresAt } = useDemoSession();
  return isDemo ? { severity: BANNER_SEVERITY.INFO, expiresAt } : null;
}
