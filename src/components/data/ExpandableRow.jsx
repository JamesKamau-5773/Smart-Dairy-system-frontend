import { useId, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { VISIBLE_FROM, cellClass, collapsibleColumns, widestVisibleFrom } from './DataTable';

/**
 * One record's row in a fixed-layout table, from the same column definitions as its header,
 * with a details row under it that a button in `toggleColumnId`'s cell opens.
 *
 * The details list, in this order:
 * - `details`: values that are never a column, at every width;
 * - columns marked `visibleFrom`, while they are hidden (each detail hides once its column
 *   shows);
 * - columns marked `showInDetails`, while some column is hidden: a value the cell cuts short
 *   there (a long name), shown in full so a touch screen, which can't hover, can still read
 *   it. From the widest `visibleFrom` up the cell has room to show it whole.
 * Without `details`, the button and the details row disappear from the widest `visibleFrom`
 * up, where every column fits.
 *
 * columns:          [{ id, header, render(row) → node, renderDetail?(row) → node, cellClassName?,
 *                      detailLabel?, visibleFrom?, showInDetails?, … }] (see DataTable.jsx);
 *                   `renderDetail` is the value as the details show it (default: render),
 *                   `detailLabel` names it when the header is not plain text
 * details:          [{ id, label, render(row) → node }]
 * row:              the record passed to each column's render
 * toggleColumnId:   the column whose cell holds the details button
 * toggleLabel:      the button's accessible name, e.g. "More details for Joyce · 002"
 * className:        classes for the record's <tr>
 * detailsClassName: classes for the details cell (e.g. to line it up with a column)
 * busy:             true while the record is being saved (aria-busy on its <tr>)
 */
export default function ExpandableRow({ columns, details = [], row, toggleColumnId, toggleLabel, className = '', detailsClassName = '', busy = false }) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const folded = collapsibleColumns(columns);
  const widest = widestVisibleFrom(columns);
  // From the widest `visibleFrom` up every column shows (and no value is cut short).
  const allFit = widest ? VISIBLE_FROM[widest].detail : '';
  const fromColumn = (column, hide) => ({ id: column.id, label: column.detailLabel ?? column.header, render: column.renderDetail ?? column.render, hide });
  const entries = [
    ...details.map((detail) => ({ ...detail, hide: '' })),
    // A folded column's detail hides once the column shows.
    ...folded.map((column) => fromColumn(column, VISIBLE_FROM[column.visibleFrom].detail)),
    ...columns.filter((column) => column.showInDetails && !folded.includes(column)).map((column) => fromColumn(column, allFit)),
  ];
  const hideWhenAllFit = details.length > 0 ? '' : allFit;
  // The details cell spans only the columns that always show, so it never adds a column to
  // the table at any width; columns visible past it simply have no cell in the details row.
  const alwaysShown = columns.length - folded.length;

  const toggle = entries.length > 0 && (
    <button
      type="button"
      onClick={() => setOpen((value) => !value)}
      aria-expanded={open}
      aria-controls={detailsId}
      aria-label={toggleLabel}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 hover:text-brand ${hideWhenAllFit}`}
    >
      <ChevronRight size={16} aria-hidden="true" className={`transition-transform duration-150 motion-reduce:transition-none ${open ? 'rotate-90' : ''}`} />
    </button>
  );

  return (
    <>
      <tr className={className} aria-busy={busy || undefined}>
        {columns.map((column) => (
          <td key={column.id} className={cellClass(column, column.cellClassName)}>
            {column.id === toggleColumnId ? toggle : column.render?.(row)}
          </td>
        ))}
      </tr>
      {entries.length > 0 && (
        <tr id={detailsId} hidden={!open} className={`border-b border-ink-100 bg-card ${hideWhenAllFit}`}>
          <td colSpan={alwaysShown} className={detailsClassName}>
            <dl className="m-0 flex flex-wrap gap-x-8 gap-y-2">
              {entries.map((entry) => (
                <div key={entry.id} className={`min-w-0 ${entry.hide}`.trim()}>
                  <dt className="text-meta text-ink-500">{entry.label}</dt>
                  <dd className="m-0 break-words text-body text-ink-900">{entry.render?.(row)}</dd>
                </div>
              ))}
            </dl>
          </td>
        </tr>
      )}
    </>
  );
}
