import { useQuery } from '@tanstack/react-query';
import { breedingApi } from '../lib/backendApi';
import { canSeeHeatsDue } from '../lib/navAccess';
import { useAuth } from '../contexts/AuthContext';
import { useTenant } from './useTenant';

/**
 * Cache key of the farm's heats due over `days` days. Without `days`, the key of every range:
 * what a heat logged anywhere invalidates, so each list refetches the backend's new windows.
 */
export const heatsDueQueryKey = (tenantId, farmId, days) => (
  days === undefined ? ['breeding', 'heats-due', tenantId, farmId] : ['breeding', 'heats-due', tenantId, farmId, days]
);

const isForbidden = (error) => error?.response?.status === 403;

/**
 * Cows whose heat window is open or opens within `days` days (GET /api/v1/breeding/heats-due),
 * herd-wide, soonest first, exactly as the backend sends them. Asked only for users the backend
 * gives `breeding.heats_due.view` (canSeeHeatsDue: farm hands included, no breeding page needed);
 * a 403 anyway (access changed since sign-in) is not retried and leaves `allowed` false, so the
 * caller shows nothing.
 *
 * @returns {{ allowed: boolean, query: import('@tanstack/react-query').UseQueryResult,
 *   data: { as_of: string, days: number, count: number, items: object[] } | undefined }}
 */
export function useHeatsDue({ days = 7 } = {}) {
  const { currentUser } = useAuth();
  const { tenantId, farmId } = useTenant();
  const hasAccess = canSeeHeatsDue(currentUser);

  const query = useQuery({
    queryKey: heatsDueQueryKey(tenantId, farmId, days),
    queryFn: () => breedingApi.heatsDue(days),
    enabled: hasAccess && !!tenantId && !!farmId,
    retry: (failureCount, error) => !isForbidden(error) && failureCount < 2,
  });

  return {
    allowed: hasAccess && !isForbidden(query.error),
    query,
    data: query.data,
  };
}
