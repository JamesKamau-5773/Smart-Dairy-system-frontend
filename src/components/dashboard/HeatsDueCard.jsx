import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useHeatsDue } from '../../hooks/useHeatsDue';
import { breedingCopy } from '../../i18n/breeding';
import { shellCopy } from '../../i18n/shell';
import { formatCowIdentity } from '../../lib/cowIdentity';
import { canSeeBreeding } from '../../lib/navAccess';
import HeatDueSummary from '../breeding/HeatDueSummary';

const BREEDING_PATH = '/operations/breeding';

/**
 * Dashboard: the cows expected on heat (useHeatsDue), for anyone with heat alerts; nothing while
 * none are due. The link to AI & Pregnancy shows only with the breeding page.
 */
export default function HeatsDueCard() {
  const copy = breedingCopy.heatsDue;
  const { currentUser } = useAuth();
  const { allowed, query } = useHeatsDue();
  const items = query.data?.items ?? [];

  if (!allowed || items.length === 0) return null;

  return (
    <section className="space-y-4" aria-labelledby="heats-due-title">
      <div className="flex items-center gap-3">
        <h2 id="heats-due-title" className="text-section-title text-ink">{copy.title}</h2>
        <span className="bg-danger text-surface text-badge px-3 py-1 rounded-full">{copy.count(query.data.count)}</span>
      </div>
      <ul className="card-machined bg-surface border border-ink/10 divide-y divide-ink/10">
        {items.map((item) => (
          <li key={item.cow_id} className="p-5">
            <Link to={`/operations/animal/${item.cow_id}`} className="text-body-strong text-brand hover:underline">
              {formatCowIdentity(item)}
            </Link>
            <HeatDueSummary item={item} className="text-body text-ink-muted mt-1" />
          </li>
        ))}
      </ul>
      {canSeeBreeding(currentUser) && (
        <Link to={BREEDING_PATH} className="inline-flex items-center px-4 py-2 bg-brand text-surface text-meta rounded-lg hover:bg-brand/90 transition-colors">
          {copy.openPage(shellCopy.nav.items.breeding)}
        </Link>
      )}
    </section>
  );
}
