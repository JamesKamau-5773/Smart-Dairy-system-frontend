import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { productionApi } from '../lib/backendApi';
import { QUERY_KEYS } from '../providers/QueryProvider';
import { getListLoadState } from '../lib/listLoadState';
import { TABLE_GROUP_LEVELS, toTotalsParams } from '../lib/periodTotals';
import { useTenant } from './useTenant';
import { useDailyRowsByMonth } from './useDailyRowsByMonth';
import { useProductionGroupTotals, useProductionSummary } from './usePeriodTotals';

/**
 * Everything the Production Log shows, from one set of filters: the rows (one per cow per farm
 * day, BR-034, read a month at a time: useDailyRowsByMonth), the group totals, the summary and
 * the status counts, all requested with the same filters so they agree. Rows come back as the
 * API sent them; the page maps them for display.
 *
 * filters: { search, session }  ('all' and '' mean no filter)
 * range:   { from, to } as YYYY-MM-DD (the page's default is the current year)
 */
export function useProductionData({ filters, range }) {
  const { tenantId, farmId } = useTenant();
  const filterParams = toTotalsParams(filters);
  const tableParams = toTotalsParams({ ...filters, date_from: range.from, date_to: range.to });

  const rows = useDailyRowsByMonth({ params: filterParams, range });

  // The status counts (verified, pending, flagged…), the cow-days matching and the records per
  // session, for the whole range, from the daily list's `summary` and `meta` (one small read).
  // Under the rows' key, so saving a record refetches them; the verify hook refreshes this key.
  const totalsQuery = useQuery({
    queryKey: [...QUERY_KEYS.YIELD_TOTALS(tenantId, farmId), tableParams],
    queryFn: () => productionApi.dailyYieldTotals(tableParams),
    placeholderData: keepPreviousData,
  });

  const groupTotals = useProductionGroupTotals(tableParams, { levels: TABLE_GROUP_LEVELS });
  const summary = useProductionSummary({ range, filters });
  const sessionCounts = totalsQuery.data?.sessionCounts;
  const sessionsWithRecords = useMemo(
    () => Object.keys(sessionCounts ?? {}).filter((name) => Number(sessionCounts[name]) > 0),
    [sessionCounts],
  );

  return {
    rows: {
      ...rows,
      // How many cow-days match in the whole range (`meta.total`); null when not sent.
      total: totalsQuery.data?.cowDays ?? null,
      // Sessions with a record anywhere in the range (the backend's counts), so the session
      // columns stay the same as older months are read.
      sessionsWithRecords,
    },
    totals: {
      data: totalsQuery.data ?? null,
      loadState: getListLoadState({ status: totalsQuery.status, fetchStatus: totalsQuery.fetchStatus, data: totalsQuery.data }),
      refetch: totalsQuery.refetch,
    },
    groupTotals,
    summary,
  };
}
