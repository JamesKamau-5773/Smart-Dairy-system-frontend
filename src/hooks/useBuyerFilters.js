import { useFilterState } from './useFilterState';
import { BUYER_SORTS } from '../lib/buyerBalance';

// Buyers List filters. The balance status and the order live in the address, so a reload or a
// shared link keeps them; the search stays in the page (names and phone numbers never go in a URL).
// The order is not a filter: it is not counted as one, and Reset leaves it as chosen.
export const BUYER_FILTER_DEFAULTS = Object.freeze({ search: '', status: 'all', sort: 'owed' });
export const BUYER_STATUSES = Object.freeze(['all', 'outstanding', 'settled']);
const URL_KEYS = Object.freeze(['status', 'sort']);
const ALLOWED = Object.freeze({ status: BUYER_STATUSES, sort: BUYER_SORTS });
const UNCOUNTED = Object.freeze(['sort']);

/** The buyers list's search, balance status and order. */
export function useBuyerFilters() {
  const { values, setValue, activeCount, reset } = useFilterState(BUYER_FILTER_DEFAULTS, { urlKeys: URL_KEYS, allowed: ALLOWED, uncounted: UNCOUNTED });
  return {
    values,
    activeCount,
    reset,
    setSearch: (value) => setValue('search', value),
    setStatus: (value) => setValue('status', value),
    setSort: (value) => setValue('sort', value),
  };
}
