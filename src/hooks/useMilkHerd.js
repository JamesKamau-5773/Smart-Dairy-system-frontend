import { useQuery } from '@tanstack/react-query';
import { useTenant } from './useTenant';
import { QUERY_KEYS } from '../providers/QueryProvider';
import { herdApi, safetyApi } from '../lib/backendApi';

// The list as sent, or the older cached shapes ({ items } / { data }).
const asList = (raw) => (Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : Array.isArray(raw?.data) ? raw.data : []);

/**
 * The farm's herd for the milk forms, and which cows' milk is held (active hardlocks from the
 * backend). `isLocked(cowId)`: true when that cow's milk must not be recorded for sale.
 */
export function useMilkHerd() {
  const { tenantId, farmId } = useTenant();
  const herdQuery = useQuery({
    queryKey: QUERY_KEYS.COWS(tenantId, farmId),
    queryFn: () => herdApi.list(),
    enabled: !!farmId,
  });
  const { data: hardlocksRaw } = useQuery({
    queryKey: ['hardlocks', tenantId, farmId],
    queryFn: () => safetyApi.activeHardlocks(),
    enabled: !!farmId,
  });
  const hardlocks = asList(hardlocksRaw);
  const isLocked = (cowId) => {
    if (!cowId) return false;
    const id = String(cowId);
    return hardlocks.some((lock) => lock.cow_id === id || lock.cow_id === id.replace(/^C-?/i, ''));
  };
  return { herd: asList(herdQuery.data), isLoading: herdQuery.isPending, isError: herdQuery.isError, isLocked };
}
