import { useCallback, useMemo } from 'react';
import { useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getApiErrorMessage, productionApi } from '../lib/backendApi';
import { findDailyRecord, withRecord, withVerifyAnswer } from '../lib/dailyYieldCache';
import { createKeyedBatch } from '../lib/keyedBatch';
import { isQueuedOffline, queuedOfflineMessage } from '../lib/offlinePolicy';
import { reportError } from '../lib/telemetry';
import { productionCopy as copy } from '../i18n/production';
import { QUERY_KEYS } from '../providers/QueryProvider';
import { useTenant } from './useTenant';

/**
 * Verifying a milk record (PATCH /production/yield/:id/verify). The only place it happens: the
 * Production Log's rows and sheet call `verify({ id })` (the record's id) and read
 * `isVerifying(id)`.
 *
 * - On click, the record's session shows Verified in every cached cow-day list; the cow-day's own
 *   status is the backend's and is never changed here.
 * - On success the session takes the server's record (status, verified_at, verified_by_name) and
 *   its cow-day the answer's `day_status` (BR-047): no list is read again. The status counts are
 *   read again in the background, once for verifies that overlap, after the last of them is
 *   answered. Verifying changes no litres, so the group totals and the summary are not refetched.
 * - Saved on this phone to send later (apiClient's offline queue, with the request's
 *   Idempotency-Key): the session keeps Verified, with the usual "saved on this phone" message.
 *   When the queue gets the server's answer, its refresh brings the server's status back.
 * - On failure the session goes back to what it was, with the usual error message (plan and
 *   subscription refusals are told by the central handling, in getApiErrorMessage).
 */
// The status counts don't depend on the record's day: every verify shares one batch.
const COUNTS = 'counts';

export function useVerifyMilkRecord() {
  const queryClient = useQueryClient();
  const { tenantId, farmId } = useTenant();
  const mutationKey = useMemo(() => ['verify-milk-record', tenantId, farmId], [tenantId, farmId]);
  const dailyKey = useMemo(() => QUERY_KEYS.YIELD_DAILY(tenantId, farmId), [tenantId, farmId]);

  // The one way verifying changes the cached cow-day lists: every list, its items transformed.
  const updateDailyLists = useCallback((transform) => queryClient.setQueriesData(
    { queryKey: dailyKey },
    (data) => (Array.isArray(data?.items) ? { ...data, items: transform(data.items) } : data),
  ), [queryClient, dailyKey]);

  // What else verifying changes on the server: the status counts. The record and its cow-day's
  // status are already the server's; a failed refresh only leaves the counts until the next read.
  const refreshCounts = useCallback(() => queryClient
    .invalidateQueries({ queryKey: QUERY_KEYS.YIELD_TOTALS(tenantId, farmId) })
    .catch((error) => reportError(error, { where: 'productionLog.verify.refresh' })), [queryClient, tenantId, farmId]);

  // Verifies that overlap share one counts read, run when the last is answered.
  const countsRefresh = useMemo(() => createKeyedBatch(refreshCounts), [refreshCounts]);

  const mutation = useMutation({
    mutationKey,
    mutationFn: ({ id }) => productionApi.verifyYield(id),
    onMutate: async ({ id }) => {
      countsRefresh.join(COUNTS);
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
      updateDailyLists(withVerifyAnswer(id, result));
    },
    onError: (error, { id }, context) => {
      if (context?.previous) updateDailyLists(withRecord(id, () => context.previous));
      reportError(error, { where: 'productionLog.verify' });
      toast.error(getApiErrorMessage(error, copy.verifyFailed));
    },
    onSettled: (result, error, variables, context) => {
      if (context?.listWasLoading) queryClient.invalidateQueries({ queryKey: dailyKey });
      // Only a verify the server saved changes the counts; a refused or queued one doesn't. Not
      // awaited: the row is done once the server's answer is in.
      countsRefresh.leave(COUNTS, { needsRun: !error && !isQueuedOffline(result) });
    },
  });

  // The records being verified now (from click until the server's answer is in).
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
