import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { formatCowIdentity } from '../../lib/cowIdentity';
import { formatDateRange } from '../../lib/dateFormat';
import { canOpenAnimal } from '../../lib/navAccess';
import { breedingCopy } from '../../i18n/breeding';

/** "Open now" or "Opens in 3 days", from the backend's `is_open` and `days_until_start`. */
function heatDueStatus(item) {
  const copy = breedingCopy.heatsDue;
  if (item?.is_open) return copy.openNow;
  return typeof item?.days_until_start === 'number' ? copy.opensIn(item.days_until_start) : null;
}

/**
 * One cow from GET /api/v1/breeding/heats-due: its name and tag (a link to the cow's record for
 * users who can open it, plain text otherwise), whether the window is open or when it opens, and
 * the window's dates, all as the backend sent them.
 */
export default function HeatDueSummary({ item }) {
  const copy = breedingCopy.heatsDue;
  const { currentUser } = useAuth();
  const status = heatDueStatus(item);
  const window = formatDateRange(item.window_start, item.window_end);
  const cow = formatCowIdentity(item);

  return (
    <div className="min-w-0">
      {canOpenAnimal(currentUser) ? (
        <Link to={`/operations/animal/${encodeURIComponent(item.cow_id)}`} className="text-body-strong text-brand hover:underline">
          {cow}
        </Link>
      ) : (
        <p className="text-body-strong text-ink">{cow}</p>
      )}
      <p className="mt-1 text-meta text-ink-muted">
        {status && <span className={item.is_open ? 'text-danger-900' : 'text-ink'}>{status}</span>}
        {status && window && <span aria-hidden="true"> · </span>}
        {window && <span>{copy.window(window)}</span>}
      </p>
    </div>
  );
}
