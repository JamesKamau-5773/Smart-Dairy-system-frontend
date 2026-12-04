/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef } from 'react';
import localforage from 'localforage';
import { QueryClient } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useAuth } from '../contexts/AuthContext';
import offlineQueue, { QUEUE_ANSWERED_EVENT } from '../lib/offlineQueue';
import { DATA_SAVER_EVENT, DATA_SAVER_STALE_TIME_MS, NORMAL_STALE_TIME_MS, isDataSaverEnabled } from '../lib/dataSaver';

const OFFLINE_RETRY_INTERVAL_MS = 30 * 1000;

const queryStorage = localforage.createInstance({
  name: 'jivu',
  storeName: 'query_cache',
});

function getCacheNamespace(user) {
  if (!user) return 'anonymous';
  const actorId = user.id ?? user.user_id ?? user.identifier ?? 'unknown-actor';
  const tenantId = user.tenant_id ?? 'unknown-tenant';
  const farmId = user.farm_id ?? 'unknown-farm';
  return `${actorId}:${tenantId}:${farmId}`;
}

// Centralized Query Keys mapping
export const QUERY_KEYS = {
  // The herd list (herdApi.list). One key for every screen, so the offline prefetch fills the
  // same cache entry the Cow Register, milk form and reports read.
  COWS: (tenantId, farmId) => ['herd', tenantId, farmId],
  DASHBOARD_SUMMARY: (tenantId, farmId) => [tenantId, farmId, 'dashboard_summary'],
  YIELD_SUMMARY: (tenantId, farmId) => [tenantId, farmId, 'yield_summary'],
  MILK_DISPOSITIONS: (tenantId, farmId) => [tenantId, farmId, 'milk_dispositions'],
  UNIT_COST: (tenantId, farmId) => [tenantId, farmId, 'unit_cost'],
  HARDLOCKS: (tenantId, farmId) => [tenantId, farmId, 'hardlocks'],
  CUSTOMERS: (tenantId, farmId) => ['customers', tenantId, farmId],
  LEDGER_ENTRIES: (tenantId, farmId) => [tenantId, farmId, 'ledger_entries'],
  LEDGER_SUMMARY: (tenantId, farmId) => [tenantId, farmId, 'ledger_summary'],
  LEDGER_GROUP_TOTALS: (tenantId, farmId) => [tenantId, farmId, 'ledger_group_totals'],
  YIELD_ROWS: (tenantId, farmId) => ['production-yield-rows', tenantId, farmId],
  // Under YIELD_ROWS, so a save refetches them: the cow-day lists (one entry per params) and the
  // status counts (the yield list's `summary`).
  YIELD_DAILY: (tenantId, farmId) => ['production-yield-rows', tenantId, farmId, 'daily'],
  YIELD_TOTALS: (tenantId, farmId) => ['production-yield-rows', tenantId, farmId, 'totals'],
  PRODUCTION_PERIOD_SUMMARY: (tenantId, farmId) => [tenantId, farmId, 'production_period_summary'],
  PRODUCTION_GROUP_TOTALS: (tenantId, farmId) => [tenantId, farmId, 'production_group_totals'],
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: isDataSaverEnabled() ? DATA_SAVER_STALE_TIME_MS : NORMAL_STALE_TIME_MS,
      retry: 2,                 
      refetchOnWindowFocus: false,
    },
    mutations: {
      // Offline writes are handled by apiClient's queue, not by React Query. With the default
      // 'online' mode a save made offline would sit paused (no queue entry, no message) and
      // fire later without the farmer knowing. 'always' sends it now: replayable writes are
      // queued with a "saved on this phone" message, online-only ones (payments, payroll) fail
      // with a clear error.
      networkMode: 'always',
    },
  },
});

export function QueryProvider({ children }) {
  const { currentUser } = useAuth();
  const namespace = getCacheNamespace(currentUser);
  const previousNamespace = useRef(namespace);
  const persister = useMemo(() => createAsyncStoragePersister({
    storage: queryStorage,
    key: `rq_cache_v2:${namespace}`,
    throttleTime: 1000,
  }), [namespace]);

  useEffect(() => {
    if (previousNamespace.current !== namespace) {
      queryClient.clear();
      previousNamespace.current = namespace;
    }
  }, [namespace]);

  useEffect(() => {
    // Data saver keeps data "fresh" longer, so pages refetch less often on mobile data.
    const onDataSaverChange = (event) => {
      const queries = queryClient.getDefaultOptions().queries ?? {};
      queryClient.setDefaultOptions({
        ...queryClient.getDefaultOptions(),
        queries: { ...queries, staleTime: event.detail ? DATA_SAVER_STALE_TIME_MS : NORMAL_STALE_TIME_MS },
      });
    };
    window.addEventListener(DATA_SAVER_EVENT, onDataSaverChange);
    return () => window.removeEventListener(DATA_SAVER_EVENT, onDataSaverChange);
  }, []);

  useEffect(() => {
    // The one refresh after queued changes: whatever started the flush, once the server answered
    // them, lists are read again. Saved ones appear as real rows; a held or refused one no longer
    // shows as done (e.g. a verify shown ahead of its answer goes back to the server's status).
    const onAnswered = () => { queryClient.invalidateQueries(); };
    window.addEventListener(QUEUE_ANSWERED_EVENT, onAnswered);
    return () => window.removeEventListener(QUEUE_ANSWERED_EVENT, onAnswered);
  }, []);

  useEffect(() => {
    // Flush any queued offline writes when back online
    if (typeof indexedDB === 'undefined') return; // test env or old browser — skip

    const onOnline = () => {
      // Lists are refreshed by the queue's answered event (below), as for every other flush.
      offlineQueue.flush().catch((e) => console.warn('offlineQueue flush failed', e));
    };

    // Entries that failed while online back off (offlineQueue retryDelay); without a timer they
    // would wait for the next reconnect. flush() skips entries whose retry time hasn't come yet.
    const onVisible = () => {
      if (document.visibilityState === 'visible') onOnline();
    };
    const retryTimer = window.setInterval(() => {
      if (navigator.onLine) onOnline();
    }, OFFLINE_RETRY_INTERVAL_MS);

    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    // Try a flush on startup as well
    onOnline();

    return () => {
      window.clearInterval(retryTimer);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: 1000 * 60 * 60 * 24 * 7,
        buster: 'jivu-query-cache-v2',
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}