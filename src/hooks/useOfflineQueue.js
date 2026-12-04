import { useEffect, useState } from 'react';
import offlineQueue from '../lib/offlineQueue';
import { heldReason, QUEUE_STATUS } from '../lib/offlineMutationStore';

/** Live connection state plus the current user's queued (unsent) changes. */
export function useOfflineQueue() {
  const [online, setOnline] = useState(() => navigator.onLine);
  const [entries, setEntries] = useState([]);
  const [flushing, setFlushing] = useState(false);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      offlineQueue.getAll()
        .then((items) => { if (active) setEntries(items); })
        .catch(() => { if (active) setEntries([]); });
    };
    const onOnline = () => { setOnline(true); refresh(); };
    const onOffline = () => setOnline(false);
    const onFlushing = (event) => setFlushing(Boolean(event?.detail));

    refresh();
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('offlineQueue:updated', refresh);
    window.addEventListener('offlineQueue:flushing', onFlushing);
    return () => {
      active = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('offlineQueue:updated', refresh);
      window.removeEventListener('offlineQueue:flushing', onFlushing);
    };
  }, []);

  const countOf = (status) => entries.filter((entry) => entry.status === status).length;
  // Held changes by reason (HOLD_REASON): refused only for the session or the farm's state, sent
  // once that reason is gone. Never counted as needing attention.
  const heldCounts = {};
  for (const entry of entries) {
    const reason = heldReason(entry);
    if (reason) heldCounts[reason] = (heldCounts[reason] ?? 0) + 1;
  }
  return {
    online,
    entries,
    flushing,
    pendingCount: entries.length,
    needsAttentionCount: countOf(QUEUE_STATUS.NEEDS_ATTENTION),
    heldCounts,
  };
}
