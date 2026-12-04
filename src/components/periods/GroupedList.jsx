import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { ancestorKeys, buildGroupTree, defaultOpenKeys, expandAll } from '../../lib/groupTree';
import { GROUP_LEVELS } from '../../lib/periodTotals';
import { farmToday } from '../../lib/localDate';
import { GroupRowCard, GroupRowTable } from './GroupRow';
import { LEVEL_STYLES } from './groupLevels';
import { commonCopy } from '../../i18n/common';
import { CardSkeletons, ListLoadMessage, TableSkeletonRows } from '../ui/ListLoadState';

/**
 * Records grouped by date (the page's `config.levels`) using `record.bucket` keys.
 * Header totals come from the group-totals endpoint, looked up by key, never from rows.
 *
 * config: {
 *   levels?: ['year', 'month', 'day'],
 *   noun: [singular, plural], describeSummary(totals) → string,
 *   columnTotals: { [columnId]: (totals) → node }, labelMeta?(totals) → node   (table)
 *   renderSummary(totals) → node                                              (cards)
 *   groupLabel?(node) → string   a group's name (default: groupLabel in lib/groupTree)
 *   markToday?: true             labels the farm's current day group "Today"
 * }
 * today: the farm's day (YYYY-MM-DD) from the response that carries the records
 *   (`meta.farm_today`, BR-035); the session's `farm_today` when not given.
 * variant: 'cards' (div list) or 'table' (rows inside a <tbody>; pass `columns`).
 * focus: { key, nonce } opens that group and scrolls to it.
 * onOpenChange(openKeys): told the open group keys (a Set) whenever they change, for a page
 *   whose data hook reads records group by group.
 * groupStates: Map of group key → { loadState, error, onRetry } for a group whose records
 *   aren't here yet ('loading', 'offline' or 'error'): its open days show skeletons or the
 *   load message (`rowsLabel` names the records), never "no records".
 */
export default function GroupedList({
  records,
  getBucket,
  groups,
  groupsUnavailable = false,
  onRetryGroups,
  config,
  renderRecord,
  variant = 'cards',
  columns = [],
  focus,
  today: listToday = null,
  onOpenChange,
  groupStates,
  rowsLabel,
}) {
  const containerRef = useRef(null);
  const levels = config.levels ?? GROUP_LEVELS;
  const tree = useMemo(() => buildGroupTree(records, getBucket, groups, levels), [records, getBucket, groups, levels]);
  const labelOf = config.groupLabel;
  const display = useMemo(() => expandAll(tree.roots, labelOf), [tree, labelOf]);
  // Every key a display node stands for → that node's key.
  const displayKeyOf = useMemo(() => {
    const map = new Map();
    const walk = (node) => {
      node.keys.forEach((key) => map.set(key, node.key));
      node.children.forEach(walk);
    };
    display.forEach(walk);
    return map;
  }, [display]);

  const today = listToday ?? farmToday();
  const [expanded, setExpanded] = useState(null);
  const open = useMemo(() => expanded ?? defaultOpenKeys(tree, today), [expanded, tree, today]);
  const toggle = (key) => setExpanded(() => {
    const next = new Set(open);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  // The open groups, told to the page after each change (its callback kept current in a ref).
  const onOpenChangeRef = useRef(onOpenChange);
  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);
  useEffect(() => {
    onOpenChangeRef.current?.(open);
  }, [open]);

  // A new focus request (a tapped chart bar) opens that group and its parents.
  const [handledFocus, setHandledFocus] = useState(null);
  if (focus && focus !== handledFocus && displayKeyOf.has(focus.key)) {
    setHandledFocus(focus);
    const shown = displayKeyOf.get(focus.key);
    setExpanded(new Set([...open, ...ancestorKeys(tree.nodes, focus.key), ...ancestorKeys(tree.nodes, shown)]));
  }

  useEffect(() => {
    if (!handledFocus?.key) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const root = variant === 'table' ? containerRef.current?.closest('table') : containerRef.current;
      root?.querySelector(`[data-group-keys~="${CSS.escape(handledFocus.key)}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [handledFocus, variant]);

  const [singular, plural] = config.noun;
  // The farm's current day (its date from the backend's timezone), when the page asks for it.
  const isToday = (node) => Boolean(config.markToday) && node.level === 'day' && node.keys.includes(today);
  const ariaLabel = (node) => {
    const count = node.totals?.count ?? null;
    const description = node.totals ? config.describeSummary(node.totals) : commonCopy.groups.totalsUnavailable;
    const label = isToday(node) ? `${node.label}, ${commonCopy.groups.today}` : node.label;
    return `${label}, ${count == null ? commonCopy.groups.countUnavailable : `${count} ${count === 1 ? singular : plural}`}, ${description}`;
  };
  const rowProps = (node) => ({ node, config, isOpen: open.has(node.key), onToggle: () => toggle(node.key), ariaLabel: ariaLabel(node), isToday: isToday(node) });

  const emptyDay = (node) => (node.records.length === 0
    ? <p className="px-4 py-3 text-meta text-ink-muted">{commonCopy.groups.emptyDay}</p>
    : null);

  // The state of the group a day's records come from (the day or a group above it), if they
  // aren't here yet.
  const pendingOf = (node) => (groupStates?.size
    ? ancestorKeys(tree.nodes, node.key).map((key) => groupStates.get(key)).find(Boolean) ?? null
    : null);
  const pendingMessage = (pending) => (
    <ListLoadMessage state={pending.loadState} label={rowsLabel} error={pending.error} onRetry={pending.onRetry} />
  );
  const dayCards = (node) => {
    const pending = pendingOf(node);
    if (pending?.loadState === 'loading') return <div className="divide-y divide-ink/10 border-b border-ink/10" aria-busy="true"><CardSkeletons rows={2} /></div>;
    if (pending) return <div className="border-b border-ink/10">{pendingMessage(pending)}</div>;
    return <div className="divide-y divide-ink/10 border-b border-ink/10">{node.records.map((record) => renderRecord(record))}{emptyDay(node)}</div>;
  };
  const dayRows = (node) => {
    const pending = pendingOf(node);
    if (pending?.loadState === 'loading') return <TableSkeletonRows columns={columns.length} rows={2} />;
    if (pending) return <tr><td colSpan={columns.length} className="p-0">{pendingMessage(pending)}</td></tr>;
    return node.records.length ? node.records.map((record) => renderRecord(record)) : <tr><td colSpan={columns.length}>{emptyDay(node)}</td></tr>;
  };

  // Offsets match the page scroller's padding (p-4 sm:p-6 md:p-8) so the header meets the app bar.
  const sticky = (level) => (level === 'month' ? 'sticky -top-4 z-10 sm:-top-6 md:-top-8' : '');

  const renderCards = (node) => (
    <section key={node.key} aria-label={node.label}>
      <GroupRowCard {...rowProps(node)} sticky={sticky(node.level)} />
      {open.has(node.key) && (node.level === 'day' ? dayCards(node) : node.children.map(renderCards))}
    </section>
  );

  const renderRows = (node) => (
    <Fragment key={node.key}>
      <GroupRowTable {...rowProps(node)} columns={columns} sticky={sticky(node.level)} />
      {open.has(node.key) && (node.level === 'day' ? dayRows(node) : node.children.map(renderRows))}
    </Fragment>
  );

  const groupsNotice = groupsUnavailable && (
    <div role="status" className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 bg-ink-50 px-4 py-2 text-meta text-ink-muted">
      <span>{commonCopy.groups.totalsFailed}</span>
      {onRetryGroups && (
        <button type="button" onClick={() => onRetryGroups()} className="inline-flex min-h-11 items-center text-control text-brand hover:underline">
          {commonCopy.list.tryAgain}
        </button>
      )}
    </div>
  );

  const ungroupedLabel = commonCopy.groups.ungrouped;

  if (variant === 'table') {
    return (
      <>
        {groupsNotice && <tr ref={containerRef}><td colSpan={columns.length} className="p-0">{groupsNotice}</td></tr>}
        {!groupsNotice && <tr ref={containerRef} aria-hidden="true" className="hidden" />}
        {display.map(renderRows)}
        {tree.ungrouped.length > 0 && (
          <>
            <tr className={LEVEL_STYLES.day}><td colSpan={columns.length} className="px-4 py-2 text-ink-muted">{ungroupedLabel}</td></tr>
            {tree.ungrouped.map((record) => renderRecord(record))}
          </>
        )}
      </>
    );
  }

  return (
    <div ref={containerRef}>
      {groupsNotice}
      {display.map(renderCards)}
      {tree.ungrouped.length > 0 && (
        <section aria-label={ungroupedLabel}>
          <p className={`${LEVEL_STYLES.day} border-b border-ink/10 px-4 py-2 text-ink-muted`}>{ungroupedLabel}</p>
          <div className="divide-y divide-ink/10">{tree.ungrouped.map((record) => renderRecord(record))}</div>
        </section>
      )}
    </div>
  );
}
