import { productionCopy } from '../../i18n/production';
import { enumLabel } from '../../lib/enumLabel';

// The word carries the status, in the farmer's language; no icon or border. The normal states
// stay quiet, and only the exceptions are strong: a flag in the danger colour (as a significant
// drop is), milk kept apart in ink.
const STYLES = {
  Verified: 'text-body text-ink-600',
  Pending: 'text-body text-ink-600',
  Flagged: 'text-body-strong text-danger-900',
  Isolated: 'text-body-strong text-ink-900',
};

/** A milk record's status (normalized: Verified, Pending, Flagged, Isolated); "—" when the backend sent none. */
export default function MilkStatusText({ status }) {
  if (!status) return <span className="text-body text-ink-muted">—</span>;
  return <span className={STYLES[status] ?? 'text-body text-ink-700'}>{enumLabel(productionCopy.statuses, status)}</span>;
}
