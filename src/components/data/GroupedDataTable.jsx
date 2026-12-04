import { useCallback } from 'react';
import GroupedList from '../periods/GroupedList';
import { TableHead } from './DataTable';
import { CardSkeletons, ListLoadMessage, SlowLoadingHint, StaleDataNotice, TableSkeletonRows } from '../ui/ListLoadState';

/**
 * The one grouped records table (Production Log, Ledger): a brand-blue header, Year → Month
 * → Day group rows with chevrons, and the page's rows inside each day. From xl up it is a
 * fixed-layout table (columns never move as groups open and close); below xl the same groups
 * hold cards.
 *
 * Presentational. Group totals come from the API (`groups`, looked up by key) and are placed
 * by column id through `config.columnTotals`, so a total sits under the values it sums.
 *
 * columns:     [{ id, header, align?, width?, mono? }]   one source for header, rows and totals
 * rows:        records; `getBucket(row)` gives { year, month, day } keys from the API
 * config:      grouping config (levels, noun, columnTotals, labelMeta, renderSummary, describeSummary)
 * renderRow:   (row) => <tr>  (desktop)        renderCard: (row) => node  (phones and tablets)
 * loadState:   'loading' | 'ready' | 'stale' | 'error' | 'offline'  (lib/listLoadState)
 * focus:       { key, nonce } opens that group and scrolls to it
 * empty:       what to show when the loaded result has no rows
 * tableFrom:   'xl' (default) or 'md': the width the table starts at; cards below it, so
 *              phones never scroll sideways
 * scroll:      true lets the table scroll sideways when narrower than `tableClassName`'s
 *              min width (only from `tableFrom` up)
 * headerVariant, tableClassName: passed to TableHead / added to the <table>
 * onOpenChange(list, openKeys): which groups the table ('table') or the cards ('cards') have
 *   open, for a data hook that reads records group by group
 * groupStates: Map of group key → { loadState, error, onRetry } for groups whose records
 *   aren't here yet (GroupedList)
 */
export default function GroupedDataTable({
  columns,
  rows,
  getBucket,
  groups,
  groupsUnavailable = false,
  onRetryGroups,
  config,
  renderRow,
  renderCard,
  focus,
  today = null,
  loadState,
  error,
  onRetry,
  rowsLabel,
  empty,
  tableFrom = 'xl',
  scroll = false,
  headerVariant = 'brand',
  tableClassName = '',
  onOpenChange,
  groupStates,
}) {
  const isLoading = loadState === 'loading';
  const isUnavailable = loadState === 'offline' || loadState === 'error';
  const listProps = { records: rows, getBucket, groups, groupsUnavailable, onRetryGroups, config, focus, today, groupStates, rowsLabel };
  // The groups show when there are rows, or headers from the totals whose rows are read later.
  const hasRows = rows.length > 0 || (groups?.size ?? 0) > 0;
  const onTableOpen = useCallback((keys) => onOpenChange?.('table', keys), [onOpenChange]);
  const onCardsOpen = useCallback((keys) => onOpenChange?.('cards', keys), [onOpenChange]);

  if (isUnavailable) return <ListLoadMessage state={loadState} label={rowsLabel} error={error} onRetry={onRetry} />;

  // Literal class names, so Tailwind keeps them.
  const breakpoint = tableFrom === 'md'
    ? { table: 'hidden md:block', cards: 'md:hidden' }
    : { table: 'hidden xl:block', cards: 'xl:hidden' };

  return (
    <>
      {isLoading && <SlowLoadingHint label={rowsLabel} />}
      {loadState === 'stale' && <StaleDataNotice label={rowsLabel} error={error} onRetry={onRetry} />}
      <div className={scroll ? `${breakpoint.table} overflow-x-auto` : breakpoint.table}>
        <table className={`w-full table-fixed border-collapse text-left ${tableClassName}`}>
          <TableHead columns={columns} variant={headerVariant} />
          <tbody className="bg-card" aria-busy={isLoading}>
            {isLoading ? <TableSkeletonRows columns={columns.length} />
              : hasRows ? <GroupedList {...listProps} variant="table" columns={columns} renderRecord={renderRow} onOpenChange={onTableOpen} />
                : <tr><td colSpan={columns.length} className="p-10 text-center text-body text-ink-muted">{empty}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className={breakpoint.cards} aria-busy={isLoading}>
        {isLoading ? <div className="divide-y divide-ink/10"><CardSkeletons /></div>
          : hasRows ? <GroupedList {...listProps} variant="cards" renderRecord={renderCard} onOpenChange={onCardsOpen} />
            : <div className="p-6 text-center text-body text-ink-muted">{empty}</div>}
      </div>
    </>
  );
}
