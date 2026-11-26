/* eslint-disable react-refresh/only-export-components */
// Column definitions are the one source for the header, the data rows and the group
// rows, so a total always sits in the same column as the values it sums.
//
// column: { id, header, align?: 'left' | 'center' | 'right', width?: Tailwind width class,
//           headerClassName?: extra classes for this column's header,
//           wrapHeader?: true lets a long header (or its translation) wrap onto two lines,
//           visibleFrom?: 'lg' | 'xl' | '2xl': a lower-priority column, shown from that width
//                         up; below it, ExpandableRow lists its value in the row's details,
//           showInDetails?: true also lists it in ExpandableRow's details at every width (a
//                           value the cell may cut short), renderDetail?(row): how it reads there }

const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' };

/**
 * Per breakpoint: the classes that hide a column below it (its <col> and its cells), and the
 * class that hides its stand-in in a row's details from that width up. Literal class names,
 * so Tailwind keeps them.
 */
export const VISIBLE_FROM = {
  lg: { col: 'hidden lg:table-column', cell: 'hidden lg:table-cell', detail: 'lg:hidden' },
  xl: { col: 'hidden xl:table-column', cell: 'hidden xl:table-cell', detail: 'xl:hidden' },
  '2xl': { col: 'hidden 2xl:table-column', cell: 'hidden 2xl:table-cell', detail: '2xl:hidden' },
};
const BREAKPOINTS = Object.keys(VISIBLE_FROM);

/** The columns that are hidden below some width (a known `visibleFrom`). */
export const collapsibleColumns = (columns) => columns.filter((column) => VISIBLE_FROM[column.visibleFrom]);

/** The widest `visibleFrom` among `columns` (from there up every column shows), or null. */
export const widestVisibleFrom = (columns) => BREAKPOINTS.filter((breakpoint) => columns.some((column) => column.visibleFrom === breakpoint)).at(-1) ?? null;

/** Classes for a cell in `column`. Every cell already uses tabular figures (src/index.css). */
export const cellClass = (column, extra = '') => [
  'px-2 first:pl-3 last:pr-3 sm:first:pl-4 sm:last:pr-3',
  ALIGN[column.align ?? 'left'],
  VISIBLE_FROM[column.visibleFrom]?.cell,
  extra,
].filter(Boolean).join(' ');

const HEADER_VARIANTS = {
  // Solid brand fill, white uppercase labels (Ledger, Historical Checks).
  brand: { row: 'bg-brand', cell: 'h-10 text-white' },
  // Light grey fill, grey uppercase labels (Production Log).
  neutral: { row: 'border-b border-ink-200 bg-ink-100', cell: 'h-10 text-ink-600' },
};

/**
 * <colgroup> + <thead>: uppercase column labels in the `variant` style ('brand' by default).
 * Widths come from the column definitions; use it in a `table-fixed` table so columns
 * never move when groups open or close.
 */
export function TableHead({ columns, variant = 'brand' }) {
  const style = HEADER_VARIANTS[variant] ?? HEADER_VARIANTS.brand;
  return (
    <>
      <colgroup>
        {columns.map((column) => (
          <col key={column.id} className={[column.width, VISIBLE_FROM[column.visibleFrom]?.col].filter(Boolean).join(' ')} />
        ))}
      </colgroup>
      <thead>
        <tr className={style.row}>
          {columns.map((column) => (
            <th
              key={column.id}
              scope="col"
              className={cellClass(column, `${style.cell} ${column.wrapHeader ? 'break-words' : 'whitespace-nowrap'} text-label ${column.headerClassName ?? ''}`)}
            >
              {column.header}
            </th>
          ))}
        </tr>
      </thead>
    </>
  );
}
