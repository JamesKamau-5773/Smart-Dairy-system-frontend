import { Link } from 'react-router-dom';
import { useHeatsDue } from '../../hooks/useHeatsDue';
import { getListLoadState, hasRowsToShow } from '../../lib/listLoadState';
import { CardSkeletons, ListLoadNotices } from '../ui/ListLoadState';
import HeatDueSummary from '../breeding/HeatDueSummary';
import { breedingCopy } from '../../i18n/breeding';

const DAYS = 7;
const PREVIEW = 3;

/**
 * The dashboard's "Heats due (next 7 days)": the backend's count and its first few cows, soonest
 * first, with a link to the Breeding Hub. Nothing renders for users without the breeding page.
 */
export default function HeatsDueCard() {
  const copy = breedingCopy.heatsDue;
  const { allowed, query, data } = useHeatsDue({ days: DAYS });
  if (!allowed) return null;

  const state = getListLoadState(query);
  const days = data?.days ?? DAYS;
  const items = Array.isArray(data?.items) ? data.items : [];
  const shown = items.slice(0, PREVIEW);

  return (
    <section aria-labelledby="heats-due-title" className="card-machined bg-surface p-6 border border-ink/10">
      <div className="flex items-start justify-between gap-4">
        <h2 id="heats-due-title" className="text-section-title text-brand">{copy.title(days)}</h2>
        {hasRowsToShow(state) && <p className="text-stat-value text-ink tabular-nums">{data?.count ?? '—'}</p>}
      </div>

      <div className="mt-4">
        {state !== 'ready' && <ListLoadNotices state={state} label={copy.listLabel} error={query.error} onRetry={() => query.refetch()} />}
        {state === 'loading' && <div aria-busy="true"><CardSkeletons rows={2} /></div>}
        {hasRowsToShow(state) && items.length === 0 && <p className="text-body text-ink-muted">{copy.none(days)}</p>}
        {hasRowsToShow(state) && shown.length > 0 && (
          <ul className="divide-y divide-ink/10">
            {shown.map((item) => (
              <li key={item.cow_id} className="py-3 first:pt-0">
                <HeatDueSummary item={item} />
              </li>
            ))}
          </ul>
        )}
        {hasRowsToShow(state) && items.length > shown.length && (
          <p className="mt-2 text-meta text-ink-muted">{copy.more(items.length - shown.length)}</p>
        )}
      </div>

      <Link to="/operations/breeding" className="btn-secondary mt-4 inline-flex">{copy.openHub}</Link>
    </section>
  );
}
