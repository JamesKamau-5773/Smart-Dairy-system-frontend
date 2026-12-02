import { useQuery } from '@tanstack/react-query';
import { breedingApi } from '../lib/backendApi';
import { canSeeBreeding } from '../lib/navAccess';
import { useAuth } from '../contexts/AuthContext';
import { useTenant } from './useTenant';

export const heatsDueQueryKey = (tenantId, farmId, days) => ['breeding', 'heats-due', tenantId, farmId, days];

const isForbidden = (error) => error?.response?.status === 403;

/**
 * Cows whose heat window is open or opens within `days` days (GET /api/v1/breeding/heats-due),
 * herd-wide, soonest first, exactly as the backend sends them. Asked only for users with the
 * breeding page (the backend refuses the rest); a 403 anyway (access changed since sign-in) is
 * not retried and leaves `allowed` false, so the caller shows nothing.
 *
 * @returns {{ allowed: boolean, query: import('@tanstack/react-query').UseQueryResult,
 *   data: { as_of: string, days: number, count: number, items: object[] } | undefined }}
 */
export function useHeatsDue({ days = 7 } = {}) {
  const { currentUser } = useAuth();
  const { tenantId, farmId } = useTenant();
  const hasAccess = canSeeBreeding(currentUser);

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
