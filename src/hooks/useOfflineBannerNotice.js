import { useOfflineQueue } from './useOfflineQueue';
import { useAuth } from '../contexts/AuthContext';
import { HOLD_REASON } from '../lib/offlineMutationStore';
import { forHoldReleaser } from '../lib/subscription';
import { BANNER_SEVERITY } from '../lib/shellBanners';
import { shellCopy } from '../i18n/shell';

// The held reason the banner names when changes wait for more than one: a sign-in first (nothing
// is sent without one), then the farm's state.
const HELD_ORDER = [HOLD_REASON.SIGN_IN, HOLD_REASON.SUBSCRIPTION_NOT_STARTED, HOLD_REASON.SUBSCRIPTION_READ_ONLY];

/** What the connection banner says for one state (the view picks its colour and icon by `kind`). */
const notice = (kind, severity, message, queue) => ({
  kind, severity, message, flushing: queue.flushing, canReview: queue.pendingCount > 0,
});

/**
 * The connection banner's notice, or null while there is nothing to say (online, nothing waiting):
 * - 'offline': no connection, and how many saved changes wait (WARNING);
 * - 'attention': saved changes the server refused (WARNING);
 * - 'held': changes held for a sign-in or the farm's state (WARNING);
 * - 'pending': back online, changes waiting or being sent (INFO).
 * `canReview` when there are saved changes to look at; `flushing` while they are being sent.
 */
export function useOfflineBannerNotice() {
  const queue = useOfflineQueue();
  const currentUser = useAuth()?.currentUser;
  const copy = shellCopy.offline;
  const { online, pendingCount, needsAttentionCount, heldCounts, flushing } = queue;
  const heldFor = HELD_ORDER.find((reason) => heldCounts[reason] > 0);

  if (!online) {
    return notice('offline', BANNER_SEVERITY.WARNING, {
      title: copy.title,
      body: pendingCount > 0 ? `${copy.body} ${copy.waiting(pendingCount)}` : copy.body,
    }, queue);
  }
  if (needsAttentionCount > 0) {
    return notice('attention', BANNER_SEVERITY.WARNING, { body: copy.needsAttention(needsAttentionCount) }, queue);
  }
  if (heldFor) {
    const held = forHoldReleaser(currentUser, heldFor, copy.heldCanAct[heldFor], copy.held[heldFor]);
    return notice('held', BANNER_SEVERITY.WARNING, { body: held(heldCounts[heldFor]) }, queue);
  }
  if (pendingCount > 0) {
    return notice('pending', BANNER_SEVERITY.INFO, { body: flushing ? copy.sending(pendingCount) : copy.queued(pendingCount) }, queue);
  }
  return null;
}
