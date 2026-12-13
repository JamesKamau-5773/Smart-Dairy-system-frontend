import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useMilkHerd } from '../../hooks/useMilkHerd';
import { useSubmissionKeys } from '../../hooks/useSubmissionKey';
import { useInvalidateProduction } from '../../hooks/usePeriodTotals';
import { getApiErrorMessage } from '../../lib/backendApi';
import { getApiErrorCode } from '../../lib/apiErrors';
import { reportError } from '../../lib/telemetry';
import { saveMilkEntry } from '../../lib/milkSave';
import { suggestedSession } from '../../lib/milkingSessions';
import { isMilkingStatus } from '../../lib/herdUtils';
import { formatCowIdentity } from '../../lib/cowIdentity';
import { todayLocalIso } from '../../lib/localDate';
import AlertBanner from '../ui/AlertBanner';
import SessionPicker from './SessionPicker';
import { milkCopy as copy } from '../../i18n/milk';

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

// The cows a milking lists: those the backend marks as milking. If no cow carries a milking
// status (an older herd record), the whole herd is listed rather than none.
const milkingCows = (herd) => {
  const milking = herd.filter((cow) => isMilkingStatus(cow?.status));
  return milking.length > 0 ? milking : herd;
};

// What each row's save came to, as shown under the cow's name.
const ROW_LABEL = {
  saved: () => copy.saved,
  queued: () => copy.outcomeQueued,
  duplicate: () => copy.outcomeDuplicate,
};

/* =========================================================================
   PRESENTER: visual-only
========================================================================= */

export function BatchMilkUI({
  cows, isLoading, loadFailed, isLocked, date, maxDate, session, litres, rows,
  onDate, onSession, onLitres, onSubmit, isSaving, toSaveCount, message, messageType,
  onDismissMessage, onBack, onOneCow,
}) {
  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-2xl space-y-4 pb-24" noValidate>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <button type="button" onClick={onBack} aria-label={copy.back} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-button text-ink-muted hover:bg-ink/5">
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="m-0 text-page-title text-brand">{copy.batch.title}</h1>
            <p className="m-0 mt-1 text-body text-ink-muted">{copy.batch.subtitle}</p>
          </div>
        </div>
        <button type="button" onClick={onOneCow} className="inline-flex min-h-11 shrink-0 items-center text-control text-brand underline underline-offset-2">
          {copy.batch.oneCow}
        </button>
      </div>

      <div className="grid gap-3 rounded-card border border-ink/10 bg-card p-3 sm:grid-cols-2 sm:p-4">
        <div className="min-w-0 space-y-2">
          <label htmlFor="batch-milk-date" className="block text-field-label text-ink-muted">{copy.date}</label>
          <input id="batch-milk-date" type="date" value={date} max={maxDate} onChange={(event) => onDate(event.target.value)} className="input-machined w-full text-control" required />
        </div>
        <div className="min-w-0 space-y-2">
          <SessionPicker id="batch-milk-session" value={session} onChange={onSession} />
        </div>
      </div>

      {message && (
        <AlertBanner type={messageType} message={message} onDismiss={onDismissMessage} />
      )}

      {loadFailed && <p role="alert" className="text-body text-ink">{copy.batch.herdFailed}</p>}
      {!isLoading && !loadFailed && cows.length === 0 && <p className="text-body text-ink-muted">{copy.batch.noCows}</p>}

      {cows.length > 0 && (
        <ul className="m-0 list-none divide-y divide-ink/10 rounded-card border border-ink/10 bg-card p-0">
          {cows.map((cow) => {
            const id = String(cow.id);
            const name = formatCowIdentity(cow);
            const locked = isLocked(id);
            const row = rows[id];
            const note = locked ? copy.batch.held : row?.status === 'failed' ? `${copy.batch.rowFailed}: ${row.error}` : ROW_LABEL[row?.status]?.();
            return (
              <li key={id} className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <p className="m-0 truncate text-body-strong text-ink">{name}</p>
                  {note && (
                    <p id={`batch-milk-note-${id}`} className={`m-0 text-meta ${locked || row?.status === 'failed' ? 'text-danger-900' : 'text-ink-muted'}`}>{note}</p>
                  )}
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.1"
                  placeholder="0.0"
                  aria-label={copy.batch.litresFor(name)}
                  aria-describedby={note ? `batch-milk-note-${id}` : undefined}
                  aria-invalid={row?.status === 'failed' || undefined}
                  disabled={locked || isSaving}
                  value={litres[id] ?? ''}
                  onChange={(event) => onLitres(id, event.target.value)}
                  className="input-machined w-24 shrink-0 text-right text-control tabular-nums"
                />
              </li>
            );
          })}
        </ul>
      )}

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-ink/10 bg-surface p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
        <button type="submit" disabled={isSaving || toSaveCount === 0} className="btn-command mx-auto block w-full max-w-2xl py-3 disabled:opacity-70">
          {isSaving ? copy.saving : copy.batch.save(toSaveCount)}
        </button>
      </div>
    </form>
  );
}

/* =========================================================================
   CONTAINER: state and saving
========================================================================= */

/**
 * Records one milking for the whole herd: the date and session are picked once, each milking
 * cow gets a litres box, and one Save sends a record per filled row (empty rows are skipped).
 * Every row is saved the way the single-cow form saves (saveMilkEntry: its own Idempotency-Key,
 * kept on the phone when offline, duplicates answered by the backend), and shows how it went.
 */
export default function BatchMilkLog({ onOneCow }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentUser = useAuth()?.currentUser;
  const today = todayLocalIso();
  const askedDate = searchParams.get('date');
  const [date, setDate] = useState(() => (ISO_DAY.test(askedDate ?? '') && askedDate <= today ? askedDate : today));
  const [session, setSession] = useState(() => suggestedSession(currentUser).toLowerCase());
  const [litres, setLitres] = useState({});
  const [rows, setRows] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const { herd, isLoading, isError, isLocked } = useMilkHerd();
  const rowKeys = useSubmissionKeys();
  const invalidateProduction = useInvalidateProduction();

  const cows = useMemo(() => milkingCows(herd), [herd]);
  const toSave = cows
    .map((cow) => String(cow.id))
    .filter((id) => String(litres[id] ?? '').trim() !== '' && !isLocked(id));

  // A new date or session is a new milking: what the rows said about the last one no longer holds.
  const changeMilking = (apply) => (value) => {
    apply(value);
    setRows({});
    setMessage('');
  };

  const editLitres = (id, value) => {
    setLitres((current) => ({ ...current, [id]: value }));
    setRows((current) => (current[id] ? { ...current, [id]: undefined } : current));
  };

  const show = (type, text) => {
    setMessageType(type);
    setMessage(text);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSaving) return;
    if (toSave.length === 0) return show('warning', copy.batch.nothingToSave);
    if (!date || date > todayLocalIso()) return show('danger', copy.futureDate);
    if (!session) return show('danger', copy.chooseSession);

    const amounts = Object.fromEntries(toSave.map((id) => [id, Number.parseFloat(litres[id])]));
    const invalid = toSave.filter((id) => !Number.isFinite(amounts[id]) || amounts[id] < 0);
    if (invalid.length > 0) {
      setRows((current) => ({ ...current, ...Object.fromEntries(invalid.map((id) => [id, { status: 'failed', error: copy.invalidAmount }])) }));
      return show('danger', copy.batch.someFailed(invalid.length));
    }

    setIsSaving(true);
    setMessage('');
    const results = {};
    // One at a time, in the herd's order, so a phone on a weak line isn't sending them all at once.
    for (const id of toSave) {
      const entry = { cow_id: id, amount: amounts[id], session, milking_date: date };
      try {
        const outcome = await saveMilkEntry(entry, rowKeys.keyFor(id, entry));
        results[id] = { status: outcome.status };
        rowKeys.reset(id);
      } catch (error) {
        const code = getApiErrorCode(error);
        if (code === 'IDEMPOTENCY_KEY_REUSED') rowKeys.reset(id);
        reportError(error, { where: 'BatchMilkLog.save' });
        if (code === 'UNAUTHENTICATED') {
          results[id] = { status: 'failed', error: copy.signedOut };
          break;
        }
        results[id] = { status: 'failed', error: code === 'IDEMPOTENCY_IN_PROGRESS' ? copy.inProgress : getApiErrorMessage(error, copy.saveFailed) };
      }
    }

    const settled = Object.keys(results).filter((id) => results[id].status !== 'failed');
    const failed = toSave.length - settled.length;
    setRows((current) => ({ ...current, ...results }));
    // Settled rows are cleared so a second Save can't send them again; failed ones keep their litres.
    setLitres((current) => Object.fromEntries(Object.entries(current).filter(([id]) => !settled.includes(id))));
    if (settled.length > 0) invalidateProduction();
    show(failed > 0 ? 'danger' : 'success', failed > 0 ? copy.batch.someFailed(failed) : copy.batch.doneAll(settled.length));
    setIsSaving(false);
  };

  return (
    <BatchMilkUI
      cows={cows}
      isLoading={isLoading}
      loadFailed={isError && herd.length === 0}
      isLocked={isLocked}
      date={date}
      maxDate={today}
      session={session}
      litres={litres}
      rows={rows}
      onDate={changeMilking(setDate)}
      onSession={changeMilking(setSession)}
      onLitres={editLitres}
      onSubmit={handleSubmit}
      isSaving={isSaving}
      toSaveCount={toSave.length}
      message={message}
      messageType={messageType}
      onDismissMessage={() => setMessage('')}
      onBack={() => navigate(-1)}
      onOneCow={onOneCow}
    />
  );
}
