import { useCallback, useMemo } from 'react';
import { useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getApiErrorMessage, productionApi } from '../lib/backendApi';
import { findDailyRecord, withDayRows, withRecord } from '../lib/dailyYieldCache';
import { isQueuedOffline, queuedOfflineMessage } from '../lib/offlinePolicy';
import { reportError } from '../lib/telemetry';
import { productionCopy as copy } from '../i18n/production';
import { QUERY_KEYS } from '../providers/QueryProvider';
import { useTenant } from './useTenant';

/**
 * Verifying a milk record (PATCH /production/yield/:id/verify). The only place it happens: the
 * Production Log's rows and sheet call `verify(record)` and read `isVerifying(id)`.
 *
 * - On click, the record's session shows Verified in every cached cow-day list; the cow-day's own
 *   status is the backend's and is never changed here.
 * - On success the session takes the server's record (status, verified_by, verified_at). Then,
 *   in the background, the server's cow-days for that day replace the cached ones (the day's
 *   status) and the status counts are read again. Verifying changes no litres, so the group
 *   totals and the summary are not refetched. TODO(BR-047): use `day_status` instead of the
 *   one-day refetch once the backend sends it.
 * - Saved on this phone to send later (apiClient's offline queue, with the request's
 *   Idempotency-Key): the session keeps Verified, with the usual "saved on this phone" message.
 *   When the queue gets the server's answer, its refresh brings the server's status back.
 * - On failure the session goes back to what it was, with the usual error message (plan and
 *   subscription refusals are told by the central handling, in getApiErrorMessage).
 */
export function useVerifyMilkRecord() {
  const queryClient = useQueryClient();
  const { tenantId, farmId } = useTenant();
  const mutationKey = useMemo(() => ['verify-milk-record', tenantId, farmId], [tenantId, farmId]);
  const dailyKey = QUERY_KEYS.YIELD_DAILY(tenantId, farmId);

  // The one way verifying changes the cached cow-day lists: every list, its items transformed.
  const updateDailyLists = (transform) => queryClient.setQueriesData(
    { queryKey: dailyKey },
    (data) => (Array.isArray(data?.items) ? { ...data, items: transform(data.items) } : data),
  );

  // What verifying changes on the server: the day's cow-days (their status) and the status counts.
  const refreshAfterVerify = async (day) => {
    const results = await Promise.allSettled([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.YIELD_TOTALS(tenantId, farmId) }),
      day && productionApi.listDailyYield({ date_from: day, date_to: day })
        .then(({ items }) => updateDailyLists(withDayRows(items))),
    ]);
    // The record itself is already the server's; a failed refresh only leaves the day's status
    // as it was until the next read.
    results.filter((result) => result.status === 'rejected')
      .forEach((result) => reportError(result.reason, { where: 'productionLog.verify.refresh' }));
  };

  const mutation = useMutation({
    mutationKey,
    mutationFn: ({ id }) => productionApi.verifyYield(id),
    onMutate: async ({ id }) => {
      // A list read that is under way would bring back the record's old status over this one.
      const listWasLoading = queryClient.isFetching({ queryKey: dailyKey }) > 0;
      await queryClient.cancelQueries({ queryKey: dailyKey });
      const previous = queryClient.getQueriesData({ queryKey: dailyKey })
        .map(([, data]) => findDailyRecord(data, id))
        .find(Boolean) ?? null;
      updateDailyLists(withRecord(id, (entry) => ({ ...entry, status: 'VERIFIED' })));
      return { previous, listWasLoading };
    },
    onSuccess: async (result, { id }) => {
      if (isQueuedOffline(result)) {
        toast(queuedOfflineMessage());
        return;
      }
      updateDailyLists(withRecord(id, (entry) => ({ ...entry, ...result })));
      await refreshAfterVerify(result?.bucket?.day);
    },
    onError: (error, { id }, context) => {
      if (context?.previous) updateDailyLists(withRecord(id, () => context.previous));
      reportError(error, { where: 'productionLog.verify' });
      toast.error(getApiErrorMessage(error, copy.verifyFailed));
    },
    onSettled: (_result, _error, _variables, context) => {
      if (context?.listWasLoading) queryClient.invalidateQueries({ queryKey: dailyKey });
    },
  });

  // The records being verified now (from click until their day's status is back).
  const verifyingIds = useMutationState({
    filters: { mutationKey, status: 'pending' },
    select: (pending) => pending.state.variables?.id,
  });

  const { mutate } = mutation;
  const verify = useCallback((record) => {
    // A second click while the first is under way sends nothing.
    const alreadyVerifying = queryClient.isMutating({
      mutationKey,
      predicate: (pending) => pending.state.variables?.id === record.id,
    }) > 0;
    if (!alreadyVerifying) mutate({ id: record.id });
  }, [queryClient, mutationKey, mutate]);

  const isVerifying = useCallback((recordId) => verifyingIds.includes(recordId), [verifyingIds]);

  return { verify, isVerifying };
}
