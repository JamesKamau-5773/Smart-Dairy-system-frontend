import { useState } from 'react';
import { AlertTriangle, CloudOff, Loader2 } from 'lucide-react';
import { useOfflineQueue } from '../../hooks/useOfflineQueue';
import { HOLD_REASON } from '../../lib/offlineMutationStore';
import { forHoldReleaser } from '../../lib/subscription';
import { useAuth } from '../../contexts/AuthContext';
import OfflineQueueInspector from './OfflineQueueInspector';
import { shellCopy } from '../../i18n/shell';

const { offline: copy } = shellCopy;

// The held reason the banner names when changes wait for more than one: a sign-in first (nothing
// is sent without one), then the farm's state.
const HELD_ORDER = [HOLD_REASON.SIGN_IN, HOLD_REASON.SUBSCRIPTION_NOT_STARTED, HOLD_REASON.SUBSCRIPTION_READ_ONLY];

/** Plain-language connection notice shown above every app page while it matters. */
export default function OfflineBanner() {
  const { online, pendingCount, needsAttentionCount, heldCounts, flushing } = useOfflineQueue();
  const heldFor = HELD_ORDER.find((reason) => heldCounts[reason] > 0);
  const currentUser = useAuth()?.currentUser;
  const [inspectorOpen, setInspectorOpen] = useState(false);

  let tone;
  let Icon;
  let message;
  if (!online) {
    tone = 'border-warning-500/40 bg-warning-50 text-ink';
    Icon = CloudOff;
    message = (
      <>
        <strong className="text-body-strong">{copy.title}</strong>{' '}
        {copy.body}
        {pendingCount > 0 && <> {copy.waiting(pendingCount)}</>}
      </>
    );
  } else if (needsAttentionCount > 0) {
    tone = 'border-danger-500/30 bg-danger-50 text-danger-900';
    Icon = AlertTriangle;
    message = copy.needsAttention(needsAttentionCount);
  } else if (heldFor) {
    tone = 'border-warning-500/40 bg-warning-50 text-ink';
    Icon = CloudOff;
    message = forHoldReleaser(currentUser, heldFor, copy.heldCanAct[heldFor], copy.held[heldFor])(heldCounts[heldFor]);
  } else if (pendingCount > 0) {
    tone = 'border-brand-200 bg-brand-50 text-brand-900';
    Icon = Loader2;
    message = flushing ? copy.sending(pendingCount) : copy.queued(pendingCount);
  } else {
    return null;
  }

  return (
    <>
      <div role="status" aria-live="polite" className={`flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5 text-body sm:px-6 ${tone}`}>
        <Icon size={16} aria-hidden="true" className={`shrink-0 ${Icon === Loader2 && flushing ? 'animate-spin' : ''}`} />
        <p className="min-w-0 flex-1">{message}</p>
        {pendingCount > 0 && (
          <button type="button" onClick={() => setInspectorOpen(true)} className="shrink-0 text-control text-brand-800 underline-offset-2 hover:underline">
            {copy.review}
          </button>
        )}
      </div>
      <OfflineQueueInspector isOpen={inspectorOpen} onClose={() => setInspectorOpen(false)} />
    </>
  );
}
