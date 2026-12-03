import { ChevronRight } from 'lucide-react';
import MilkStatusPill from './MilkStatusPill';
import VsAverageText from './VsAverageText';

/**
 * One cow's farm day on the phone list (BR-034): one tappable row (opens its details). Cow and
 * each session's litres (`meta`, "Morning 6.0 · Evening 5.5") on the left, the day's total and
 * its change against the cow's average on the right; a status badge only for exceptions.
 * Presentational: it shows the text it is given. `busy`: a change to it is being saved.
 */
export default function MilkRecordRow({ cow, meta, litres, vsAvg, significantDrop, status, statusLabel, ariaLabel, busy = false, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={ariaLabel}
      aria-busy={busy || undefined}
      aria-haspopup="dialog"
      className="flex min-h-16 w-full items-center gap-3 !rounded-none border-b border-ink-100 bg-white py-2.5 pl-4 pr-3 text-left transition-colors hover:bg-ink-50 active:bg-ink-50"
    >
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-control text-brand">{cow}</span>
          <MilkStatusPill status={status} label={statusLabel} />
        </span>
        <span className="mt-0.5 block truncate text-meta text-ink-500">{meta || '—'}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-record-figure text-brand">{litres}</span>
        <VsAverageText vsAvg={vsAvg} significantDrop={significantDrop} className="block text-meta" />
      </span>
      <ChevronRight size={16} className="shrink-0 text-ink-400" aria-hidden="true" />
    </button>
  );
}
