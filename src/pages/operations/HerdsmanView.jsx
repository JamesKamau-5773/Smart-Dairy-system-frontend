import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTenant } from '../../hooks/useTenant';
import { convertKgToLocal } from '../../lib/units';
import { useRoutinePlans } from '../../hooks/useRoutinePlans';
import { useUnitConversions } from '../../hooks/useUnitConversions';
import { getListLoadState, hasRowsToShow } from '../../lib/listLoadState';
import { CardSkeletons, ListLoadNotices } from '../../components/ui/ListLoadState';
import AlertBanner from '../../components/ui/AlertBanner';
import { dashboardCopy } from '../../i18n/dashboard';
import { shellCopy } from '../../i18n/shell';
import { breedingCopy } from '../../i18n/breeding';
import { heatsDueQueryKey, useHeatsDue } from '../../hooks/useHeatsDue';
import HeatDueSummary from '../../components/breeding/HeatDueSummary';
import BaseModal from '../../components/ui/BaseModal';
import { LogHeatObservationForm } from '../../components/forms/breeding';
import { canLogHeat } from '../../lib/navAccess';
import { normalizeHerdOption } from '../../lib/breedingUtils';
import { isQueuedOffline, queuedOfflineMessage } from '../../lib/offlinePolicy';

export default function HerdsmanView() {
  const copy = dashboardCopy.herdsman;
  // Calf form moved to Herd Registry to keep barn-floor UI focused.
  const [successMessage, setSuccessMessage] = useState('');
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();
  const { tenantId, farmId } = useTenant();

  // The routine the manager saved in the Daily Routine Planner, from the backend.
  const routineQuery = useRoutinePlans();
  const routineLoadState = getListLoadState(routineQuery);
  const readOnlySchedule = routineQuery.data ?? [];
  // The farm's unit helpers (Unit Helpers page), to show feed in local measures.
  const unitConversions = useUnitConversions().data ?? [];

  const getContextForFeed = (feed) => {
    const id = (feed.inventory_item_id || '').toString().toLowerCase();
    const conc = (feed.concentrate || '').toString().toLowerCase();
    if (id.includes('dairymeal') || conc.includes('dairy')) return copy.dairyMeal;
    return copy.feed;
  };

  const getFeedInstructionLabel = (feed) => {
    const context = getContextForFeed(feed);
    const conv = convertKgToLocal(unitConversions, feed.inventory_item_id, feed.numeric_quantity);
    if (conv.wasConverted) {
      return copy.give(conv.value, conv.unit, context);
    }

    return copy.give(feed.numeric_quantity, 'kg', context);
  };

  // Heats due in the next 7 days, herd-wide (GET /api/v1/breeding/heats-due). Asked only for
  // users with heat alerts (breeding.heats_due.view: farm hands included, no breeding page
  // needed); without it the alerts are not shown at all.
  const heatsDue = useHeatsDue({ days: 7 });
  const heatsDueItems = Array.isArray(heatsDue.data?.items) ? heatsDue.data.items : [];
  const heatsDueState = getListLoadState(heatsDue.query);
  const heatsDueDays = heatsDue.data?.days ?? 7;

  // "Log heat" on a heat alert (breeding.heat_observation.create): the alert whose form is open.
  const [heatToLog, setHeatToLog] = useState(null);

  // A logged heat moves the cow's next window on (the backend works it out), so the alerts are
  // refetched, never changed here. Offline the form's request is queued: say so, and the refetch
  // waits for the connection.
  const handleHeatLogged = (observation, message) => {
    setHeatToLog(null);
    setSuccessMessage(isQueuedOffline(observation) ? queuedOfflineMessage() : message);
    queryClient.invalidateQueries({ queryKey: heatsDueQueryKey(tenantId, farmId) });
  };

  // Feed plan for the herd (Barn Floor Language for roughage)
  // Never filled yet: no backend feed plan is read here (unchanged).
  const [feedInstructions] = useState([]);



  return (
    <div className="animate-reveal space-y-8 max-w-6xl mx-auto">
      {successMessage && (
        <div className="fixed top-4 right-4 z-[60] w-[min(92vw,430px)]">
          <AlertBanner
            type="success"
            title={copy.taskLogged}
            message={successMessage}
            autoDismiss={2400}
            onDismiss={() => setSuccessMessage('')}
          />
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-ink/10 pb-6 gap-4">
        <div>
          <h1 className="text-page-title text-brand m-0">
            {/* The sidebar's label for this page: one key for both. */}
            {shellCopy.nav.items.farmTasks}
          </h1>
          <p className="text-meta text-ink-muted mt-2 tabular-nums">{copy.subtitle}</p>
        </div>
        <div className="flex flex-col items-end gap-3">
          
          <div className="text-label text-ink-muted">{copy.currentShift}</div>
          <div className="text-body-strong text-brand">

    {copy.morningMilking}
          </div>
          {/* Herd registry link removed to keep barn-floor UI focused */}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {heatsDue.allowed && (
          <div className="rounded-2xl border border-ink/10 bg-surface/90 p-4 ">
            <div>
              <div>
                <p className="text-label text-ink-muted">{copy.activeAlerts}</p>
                <p className="mt-2 text-stat-value text-ink">{hasRowsToShow(heatsDueState) ? heatsDue.data?.count ?? '—' : '—'}</p>
              </div>
            </div>
          </div>
        )}
        <div className="rounded-2xl border border-ink/10 bg-surface/90 p-4 ">
          <div>
            <div>
              <p className="text-label text-ink-muted">{copy.feedTasks}</p>
              <p className="mt-2 text-stat-value text-ink">{feedInstructions.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="card-machined p-8 bg-surface">
            {/* ── Today's Plan Module ── */}

            <h2 className="text-section-title text-brand mb-4">

    {copy.todaysPlan}
            </h2>
            {/* OPTIMIZED: High-contrast slate weights, cleaner tracking, and crisp line spacing */}
            <p className="max-w-prose text-body-strong text-ink mb-6">
              {copy.planHint}
            </p>
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
              {routineLoadState !== 'ready' && (
                <div className="overflow-hidden rounded-lg border border-ink/10">
                  <ListLoadNotices state={routineLoadState} label={copy.routineLabel} error={routineQuery.error} onRetry={routineQuery.refetch} />
                  {routineLoadState === 'loading' && <div aria-busy="true"><CardSkeletons rows={2} /></div>}
                </div>
              )}
              {hasRowsToShow(routineLoadState) && readOnlySchedule.length === 0 && (
                <div className="rounded-lg border border-dashed border-ink/10 bg-surface-warm p-4 text-body text-ink-muted">
                  {copy.noRoutine}
                </div>
              )}
              {readOnlySchedule.map((task) => (
                <div key={task.id} className="rounded-lg border border-ink/5 bg-surface-warm p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-meta tabular-nums text-ink-muted">{task.time}</div>
                      <div className="text-body-strong text-ink mt-1">{task.title}</div>
                      {task.description && task.description !== task.title && (
                        <p className="text-body text-ink-muted mt-3">{task.description}</p>
                      )}
                    </div>
                  </div>
                  <ul className="mt-4 space-y-2 text-body text-ink">
                    {task.checklist.split('\n').map((step) => step.trim()).filter(Boolean).map((step, index) => (
                      <li key={`${task.id}-${index}`} className="flex items-start gap-2">
                        <span className="mt-1.5 h-2 w-2 rounded-full bg-brand shrink-0" />
                        <span className="">{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="card-machined p-8 bg-surface">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
              <div className="max-w-2xl">
                <h2 className="text-section-title text-brand">

    {copy.feedMix}
                </h2>
                <p className="mt-2 max-w-prose text-body-strong text-ink">
                  {copy.feedMixHint}
                </p>
              </div>
              <span className="inline-flex items-center rounded-full border border-brand/15 bg-brand/5 px-4 py-2 text-badge text-brand whitespace-nowrap">
                {copy.cowCount(feedInstructions.length)}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 auto-rows-max">
              {feedInstructions.map((feed) => {
                const conv = convertKgToLocal(unitConversions, feed.inventory_item_id, feed.numeric_quantity);
                return (
                  <div key={feed.cow} className="rounded-xl border border-ink/5 bg-surface-warm p-5  hover: transition-shadow">
                    <div className="flex justify-between items-start mb-4 gap-3">
                      <Link to={`/operations/animal/${feed.cow}`} className="text-body-strong text-brand hover:underline">
                        {feed.cow}
                      </Link>
                      <span className="text-badge text-ink-muted bg-surface-raised px-2 py-1 rounded-full whitespace-nowrap">
                        {feed.status}
                      </span>
                    </div>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <span className="block text-label text-ink/50">{copy.dairyMeal}</span>
                        <div className="text-body-strong text-ink-muted mb-2">{getFeedInstructionLabel(feed)}</div>
                        <div className="flex items-baseline gap-2">
                          <div className="text-stat-value text-brand">{conv.value}</div>
                          <div className="text-body-strong text-ink-muted">{conv.unit}</div>
                        </div>
                        <div className="text-meta text-ink-muted mt-1">({feed.numeric_quantity} kg)</div>
                      </div>
                      <div className="border-t border-ink/5 pt-4 space-y-2">
                        <span className="block text-label text-ink/50">{copy.baseFeed}</span>
                        <strong className="block text-ink text-body">{feed.forage}</strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-7">
          {heatsDue.allowed && (
            <section aria-labelledby="herdsman-alerts-title" className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 id="herdsman-alerts-title" className="text-section-title text-brand">{copy.needsAttention}</h2>
                {hasRowsToShow(heatsDueState) && (
                  <span className="bg-danger text-white text-badge px-3 py-1.5 rounded-full whitespace-nowrap">
                    {copy.alertCount(heatsDue.data?.count ?? heatsDueItems.length)}
                  </span>
                )}
              </div>
              <p className="text-meta text-ink-muted">{breedingCopy.heatsDue.title(heatsDueDays)}</p>

              {heatsDueState !== 'ready' && (
                <ListLoadNotices state={heatsDueState} label={breedingCopy.heatsDue.listLabel} error={heatsDue.query.error} onRetry={() => heatsDue.query.refetch()} />
              )}
              {heatsDueState === 'loading' && <div aria-busy="true"><CardSkeletons rows={2} /></div>}
              {hasRowsToShow(heatsDueState) && heatsDueItems.length === 0 && (
                <p className="text-body text-ink-muted">{breedingCopy.heatsDue.none(heatsDueDays)}</p>
              )}
              {hasRowsToShow(heatsDueState) && heatsDueItems.map((item) => (
                <div key={item.cow_id} className="card-machined p-5 bg-surface border-l-4 border-l-brand flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <HeatDueSummary item={item} />
                  {canLogHeat(currentUser) && (
                    <button
                      type="button"
                      onClick={() => setHeatToLog(item)}
                      className="flex-shrink-0 text-control text-brand hover:text-brand-dark transition-colors"
                    >
                      {breedingCopy.heatsDue.logHeat}
                    </button>
                  )}
                </div>
              ))}
            </section>
          )}

          <div className="mt-10 p-6 bg-brand/8 border border-brand/25 rounded-xl flex flex-col gap-4 ">
            <div>
              <h3 className="text-section-title text-brand">{copy.readyToMilk}</h3>
              <p className="text-body text-ink-muted mt-1.5">{copy.readyHint}</p>
            </div>
            <Link to="/operations/clerk" className="btn-command flex items-center justify-center py-2.5">

    {copy.recordMilk}
            </Link>
          </div>
        </div>
      </div>

      <BaseModal closeOnBackdrop isOpen={heatToLog !== null} onClose={() => setHeatToLog(null)} title={breedingCopy.hub.heatTitle}>
        {heatToLog && (
          <LogHeatObservationForm
            herdOptions={[normalizeHerdOption(heatToLog)]}
            initialCowId={normalizeHerdOption(heatToLog).id}
            onSuccess={handleHeatLogged}
          />
        )}
      </BaseModal>

      {/* Calf creation moved to Herd Registry. */}
    </div>
  );
}
