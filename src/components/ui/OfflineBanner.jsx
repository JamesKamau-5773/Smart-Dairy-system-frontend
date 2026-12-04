import { useState } from 'react';
import { AlertTriangle, CloudOff, Loader2 } from 'lucide-react';
import { useOfflineBannerNotice } from '../../hooks/useOfflineBannerNotice';
import OfflineQueueInspector from './OfflineQueueInspector';
import { shellCopy } from '../../i18n/shell';

const { offline: copy } = shellCopy;

// Colour and icon for each kind of connection notice (useOfflineBannerNotice decides the kind).
const LOOK = {
  offline: { tone: 'border-warning-500/40 bg-warning-50 text-ink', Icon: CloudOff },
  attention: { tone: 'border-danger-500/30 bg-danger-50 text-danger-900', Icon: AlertTriangle },
  held: { tone: 'border-warning-500/40 bg-warning-50 text-ink', Icon: CloudOff },
  pending: { tone: 'border-brand-200 bg-brand-50 text-brand-900', Icon: Loader2 },
};

/**
 * Plain-language connection notice shown above every app page while it matters (what it says:
 * useOfflineBannerNotice). `compact` is the banner stack's phone layout.
 */
export function OfflineBannerView({ notice, compact = false }) {
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const look = notice && LOOK[notice.kind];
  if (!look) return null;
  const { tone, Icon } = look;
  const { title, body } = notice.message;

  return (
    <>
      <div role="status" aria-live="polite" className={`flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 text-body sm:px-6 ${compact ? 'py-1.5' : 'py-2.5'} ${tone}`}>
        <Icon size={16} aria-hidden="true" className={`shrink-0 ${notice.kind === 'pending' && notice.flushing ? 'animate-spin' : ''}`} />
        <p className="min-w-0 flex-1">
          {title && <><strong className="text-body-strong">{title}</strong>{' '}</>}
          {body}
        </p>
        {notice.canReview && (
          <button type="button" onClick={() => setInspectorOpen(true)} className="shrink-0 text-control text-brand-800 underline-offset-2 hover:underline">
            {copy.review}
          </button>
        )}
      </div>
      <OfflineQueueInspector isOpen={inspectorOpen} onClose={() => setInspectorOpen(false)} />
    </>
  );
}

/** The connection banner on its own (the app shell places it through ShellBannerStack). */
export default function OfflineBanner(props) {
  return <OfflineBannerView notice={useOfflineBannerNotice()} {...props} />;
}
