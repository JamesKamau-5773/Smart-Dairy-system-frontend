import { useCallback, useMemo, useState } from 'react';
import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { productionApi } from '../lib/backendApi';
import { bucketRange } from '../lib/chartWindow';
import { getListLoadState } from '../lib/listLoadState';
import { QUERY_KEYS } from '../providers/QueryProvider';
import { useTenant } from './useTenant';

const MONTH_KEY = /^\d{4}-\d{2}$/;

/**
 * The months a grouped list shows open: a month group ("2026-11", the backend's bucket key)
 * that is open under an open year. Days don't count: a month's days are inside it.
 */
export function openMonths(openKeys) {
  return [...openKeys].filter((key) => MONTH_KEY.test(key) && openKeys.has(key.slice(0, 4)));
}

// Sets of months are kept as sorted text ("2026-10,2026-11"), so an unchanged set is the same value.
const monthList = (text) => (text ? text.split(',') : []);
const joinMonths = (...lists) => [...new Set(lists.flat())].sort().join(',');

/**
 * The older months to read, newest first: each month in `monthSets` (open in a list, or opened
 * before for the same filters and range), inside the range and before its newest month (always
 * read).
 */
function olderMonthsOf(monthSets, firstMonth, newestMonth) {
  return monthList(joinMonths(...monthSets.map(monthList)))
    .filter((month) => month >= firstMonth && month < newestMonth)
    .reverse();
}

const stateOf = (query) => getListLoadState({ status: query.status, fetchStatus: query.fetchStatus, data: query.data?.items });

// One result per older month, in the order asked (useQueries keeps it stable while nothing changes).
const combineMonths = (results) => results.map((query) => ({
  items: query.data?.items,
  loadState: stateOf(query),
  error: query.error,
  refetch: query.refetch,
}));

/**
 * The Production Log's cow-day rows (GET /production/yield/daily, BR-034), read a month at a
 * time: the newest month of the range on open, an older month once a list shows it open. The
 * group totals give every month and day header, so nothing else is needed to draw the rest.
 *
 * One query per (filters, month inside the range), under YIELD_DAILY: a save refetches every
 * month read, the verify hook updates whichever month holds the record, and each month is kept
 * in the phone's cache on its own, so the months already read still show offline.
 *
 * params: the list's filters (search, session), without dates
 * range:  { from, to } as YYYY-MM-DD
 *
 * `showGroups(list, openKeys)` is how a list says which groups it has open ('table', 'cards':
 * both are drawn, one hidden by the screen width). A month once opened stays read while the
 * filters and range stay the same, so closing and opening it again reads nothing. `monthStates`
 * gives an older month that has no rows to show yet, by month key: `{ loadState, error, onRetry }`.
 */
export function useDailyRowsByMonth({ params, range }) {
  const { tenantId, farmId } = useTenant();
  const dailyKey = QUERY_KEYS.YIELD_DAILY(tenantId, farmId);
  const firstMonth = range.from.slice(0, 7);
  const newestMonth = range.to.slice(0, 7);

  const monthQuery = (month) => {
    const { from, to } = bucketRange({ granularity: 'month', from: range.from, to: range.to }, month);
    const monthParams = { ...params, date_from: from, date_to: to };
    return { queryKey: [...dailyKey, monthParams], queryFn: () => productionApi.listDailyYield(monthParams) };
  };

  // The newest month keeps the last answer on screen while a filter change is read.
  const newest = useQuery({ ...monthQuery(newestMonth), placeholderData: keepPreviousData });

  // The months each list has open now, and the months opened since the filters or range last
  // changed (`scope`); an unchanged set leaves the state alone.
  const scope = JSON.stringify([params, range.from, range.to]);
  const [openByList, setOpenByList] = useState({});
  const [opened, setOpened] = useState({ scope, months: '' });
  const showGroups = useCallback((list, openKeys) => {
    const months = joinMonths(openMonths(openKeys));
    setOpenByList((current) => (current[list] === months ? current : { ...current, [list]: months }));
    setOpened((current) => {
      const next = joinMonths(current.scope === scope ? monthList(current.months) : [], monthList(months));
      return current.scope === scope && current.months === next ? current : { scope, months: next };
    });
  }, [scope]);

  const openedHere = opened.scope === scope ? opened.months : '';
  const olderMonths = olderMonthsOf([...Object.values(openByList), openedHere], firstMonth, newestMonth);

  const older = useQueries({ queries: olderMonths.map(monthQuery), combine: combineMonths });

  const data = useMemo(() => {
    if (newest.data?.items === undefined) return undefined;
    return [newest.data.items, ...older.map((month) => month.items ?? [])].flat();
  }, [newest.data, older]);

  const monthStates = useMemo(() => new Map(olderMonths.flatMap((month, index) => {
    const { loadState, error, refetch } = older[index] ?? {};
    return loadState === 'loading' || loadState === 'offline' || loadState === 'error'
      ? [[month, { loadState, error, onRetry: refetch }]]
      : [];
  })), [olderMonths, older]);

  return {
    data,
    // The farm's day from the same answer as the newest rows (BR-035), for "Today".
    farmToday: newest.data?.farmToday ?? null,
    loadState: stateOf(newest),
    error: newest.error,
    isError: newest.isError,
    refetch: newest.refetch,
    monthStates,
    showGroups,
  };
}
