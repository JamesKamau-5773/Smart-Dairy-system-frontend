import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { breedingApi } from '../lib/backendApi';
import { canSeeHeatsDue } from '../lib/navAccess';
import { useTenant } from './useTenant';

/** Cache key of the farm's heat alerts (Farm Task View, dashboard); refetched after a heat is logged. */
export const heatsDueKey = (tenantId, farmId) => ['breeding', 'heats-due', tenantId, farmId];

/**
 * The farm's heat alerts as the backend has them ({ asOf, days, count, items }). Requested only
 * for a user the backend gives `breeding.heats_due.view` (canSeeHeatsDue); `allowed` says so.
 *
 * @returns {{ allowed: boolean, query: import('@tanstack/react-query').UseQueryResult<{ asOf: string|null, days: number|null, count: number, items: Array<object> }> }}
 */
export function useHeatsDue() {
  const { currentUser } = useAuth();
  const { tenantId, farmId } = useTenant();
  const allowed = canSeeHeatsDue(currentUser);
  const query = useQuery({
    queryKey: heatsDueKey(tenantId, farmId),
    queryFn: () => breedingApi.heatsDue(),
    enabled: allowed && !!tenantId && !!farmId,
  });
  return { allowed, query };
}
