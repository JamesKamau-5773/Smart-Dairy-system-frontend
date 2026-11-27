import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { farmSettingsApi, getApiErrorMessage } from '../../lib/backendApi';
import { getServerFieldErrors } from '../../lib/serverFieldErrors';
import { offlineFailureMessage } from '../../lib/offlinePolicy';
import { reportError } from '../../lib/telemetry';
import { MILKING_SESSIONS } from '../../lib/milkingSessions';
import { useAuth } from '../../contexts/AuthContext';
import { useTenant } from '../../hooks/useTenant';
import { sessionLabel } from '../../i18n/production';
import { settingsCopy as copy } from '../../i18n/settings';
import AlertBanner from '../../components/ui/AlertBanner';
import PageSkeleton from '../../components/ui/PageSkeleton';

const sameSessions = (a, b) => a.length === b.length && a.every((session) => b.includes(session));

/**
 * Farm settings: the milking sessions the farm milks (GET / PATCH /farm/settings, BR-034). Only
 * for `farm.settings.update` (the route checks it). The backend keeps the sessions in the day's
 * order and every session payload carries them, so the session is read again after a save.
 */
export default function FarmSettings() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  const { tenantId, farmId } = useTenant();
  const queryKey = ['farm-settings', tenantId, farmId];
  const settingsQuery = useQuery({ queryKey, queryFn: () => farmSettingsApi.get(), enabled: !!farmId });
  const saved = Array.isArray(settingsQuery.data?.milking_sessions) ? settingsQuery.data.milking_sessions : null;

  // The farmer's choice while editing; the saved sessions until they change something.
  const [draft, setDraft] = useState(null);
  const chosen = draft ?? saved ?? [];
  const [localError, setLocalError] = useState('');

  const save = useMutation({
    mutationFn: (sessions) => farmSettingsApi.update({ milkingSessions: sessions }),
    onSuccess: async (data) => {
      queryClient.setQueryData(queryKey, data);
      setDraft(null);
      toast.success(copy.sessions.saved);
      // The session's milking_sessions (Production Log columns) follow from /me.
      await refreshUser().catch((error) => reportError(error, { where: 'FarmSettings.refresh' }));
    },
    onError: (error) => reportError(error, { where: 'FarmSettings.save' }),
  });

  const serverFieldError = save.error ? getServerFieldErrors(save.error).milking_sessions : undefined;
  const sessionsError = localError || serverFieldError;
  const generalError = save.error && !serverFieldError
    ? offlineFailureMessage(save.error, copy.sessions.offline) ?? getApiErrorMessage(save.error, copy.sessions.failed)
    : null;

  const toggle = (session) => {
    setLocalError('');
    if (save.isError) save.reset();
    setDraft(chosen.includes(session) ? chosen.filter((item) => item !== session) : [...chosen, session]);
  };

  const submit = (event) => {
    event.preventDefault();
    if (chosen.length === 0) {
      setLocalError(copy.sessions.required);
      return;
    }
    if (saved && sameSessions(chosen, saved)) {
      toast(copy.sessions.unchanged);
      return;
    }
    // Sent in the day's order, as the backend stores them.
    save.mutate(MILKING_SESSIONS.filter((session) => chosen.includes(session)));
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-12 pt-6 sm:px-6">
      <header className="border-b border-ink/10 pb-4">
        <h1 className="m-0 text-page-title text-ink">{copy.title}</h1>
        <p className="mt-2 text-body text-ink-muted">{copy.subtitle}</p>
      </header>

      {settingsQuery.isPending && <PageSkeleton variant="card" label={copy.loading} />}
      {settingsQuery.isError && (
        <AlertBanner type="danger" message={copy.loadFailed} onRetry={() => settingsQuery.refetch()} />
      )}

      {saved && (
        <form onSubmit={submit} noValidate className="space-y-5 rounded-card border border-ink/10 bg-card p-5">
          {generalError && <AlertBanner type="danger" message={generalError} />}
          <fieldset aria-describedby={`farm-sessions-hint${sessionsError ? ' farm-sessions-error' : ''}`}>
            <legend className="text-section-title text-ink">{copy.sessions.title}</legend>
            <p id="farm-sessions-hint" className="mt-1 text-body text-ink-muted">{copy.sessions.hint}</p>
            <div className="mt-4 space-y-2">
              {MILKING_SESSIONS.map((session) => (
                <label key={session} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-button border border-ink/10 px-4 text-body text-ink hover:bg-ink/5">
                  <input
                    type="checkbox"
                    name="milking_sessions"
                    value={session}
                    checked={chosen.includes(session)}
                    onChange={() => toggle(session)}
                    className="h-5 w-5 accent-brand"
                  />
                  {sessionLabel(session)}
                </label>
              ))}
            </div>
            {sessionsError && <p id="farm-sessions-error" role="alert" className="mt-2 text-meta text-danger">{sessionsError}</p>}
          </fieldset>
          <button type="submit" disabled={save.isPending} className="btn-command w-full justify-center sm:w-auto">
            {save.isPending ? copy.sessions.saving : copy.sessions.save}
          </button>
        </form>
      )}
    </div>
  );
}
