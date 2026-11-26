/* eslint-disable react-refresh/only-export-components */
import { Link } from 'react-router-dom';
import MilkStatusText from '../MilkStatusText';
import CowIdentityText from '../CowIdentityText';
import { VISIBLE_FROM, widestVisibleFrom } from '../../data/DataTable';
import { productionCopy as copy, sessionLabel } from '../../../i18n/production';
import { formatCowIdentity } from '../../../lib/cowIdentity';
import { needsAction } from '../../../lib/milkRecords';
import { formatLitres, formatSignedLitres } from '../../../lib/numberFormat';
import { personNameText } from '../../../lib/phone';

// The Production Log table's columns: one definition per column for its header, its cells, the
// group totals under it and the row's details (ExpandableRow). Every value is the backend's,
// formatted for display; nothing is added up or compared here. Who milked and who recorded
// are never columns: they are in every row's details (milkLogDetails).
//
// Widths: the table is fixed-layout and fills its container (the window less the sidebar and
// page padding: 306 px below 1280, 322 px from 1280, at most 1278 px). Cow has no width, so it
// takes what's left; everything else is sized for its longest content in English and
// Kiswahili. Lower-priority columns show from a width up (`visibleFrom`), where Cow still keeps
// 16rem, and fold into the row's details below it: Status from 1024 px, vs 7-day from 1120 px.
// Below 1120 px the Cow cell cuts a long name short and the details carry it in full; from
// 1120 px up every column fits and the name wraps instead.

// Cell and header padding (over cellClass's own), shared by every column but the two narrow
// ones at the ends.
const CELL = '!px-4 !py-3';
const HEAD = '!px-4 !py-3';

// Where Status shows as a column; below it, the Cow cell carries an exception status itself.
const STATUS_FROM = 'lg';

export const cowLabel = (row) => formatCowIdentity({ cowName: row.cowName, cowTag: row.cowId });
/** The cow's full name for text that wraps: the name may wrap between words, the tag never breaks. */
export const cowLabelText = (row) => <CowIdentityText cow={{ cowName: row.cowName, cowTag: row.cowId }} />;
export const milkHistoryPath = (row) => `/operations/animal/${row.animalRefId ?? row.cowId}/milk-history`;

/** Who entered the record: their name, else how it arrived (`recorded_via`, BR-019), else "—". */
const recordedByText = (row) => personNameText(row.recordedBy, '')
  || copy.recordedVia[String(row.recordedVia ?? '').toLowerCase()]
  || row.recordedVia
  || '—';

/**
 * What every record's details show, on the table rows and the phone sheet: who milked and who
 * recorded ("Same as milker" only when the backend says so). Labels in the current language.
 * TODO(BR-034): with one row per cow per day, one milker per session.
 */
export function milkLogDetails() {
  return [
    { id: 'milker', label: copy.phone.milkedBy, render: (row) => personNameText(row.milker) },
    { id: 'recordedBy', label: copy.phone.recordedBy, render: (row) => (row.recordedByIsMilker === true ? copy.phone.sameAsMilker : recordedByText(row)) },
  ];
}

// Cut short to fit below `wrapFrom` (the width from which every column shows), with the full
// name on hover (title), while the link has keyboard focus, and in the row's details (touch
// screens can't hover); wrapped from `wrapFrom` up. The tag never breaks either way. Below
// STATUS_FROM, a status that needs action reads under the name, as on the phone cards.
function CowCell({ row, wrapFrom }) {
  const label = cowLabel(row);
  return (
    <div className="min-w-0">
      <div className="flex min-w-0 items-center gap-2 text-body-strong text-ink-900">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
        <Link
          to={milkHistoryPath(row)}
          title={label}
          className={`min-w-0 truncate break-words ${wrapFrom} text-ink-900 underline-offset-2 hover:text-brand hover:underline focus-visible:whitespace-normal focus-visible:text-brand focus-visible:underline focus-visible:outline-none`}
        >
          {cowLabelText(row)}
        </Link>
      </div>
      {needsAction(row.status) && (
        <div className={`mt-0.5 pl-3.5 ${VISIBLE_FROM[STATUS_FROM].detail}`}>
          <MilkStatusText status={row.status} />
        </div>
      )}
    </div>
  );
}

// What each row's litres sit under. The backend sends one row per milking (until BR-034), so
// a row has its session and its litres. When it sends one row per cow per day, replace these
// two with `morning`, `midday`, `evening` and `total` (each a right-aligned litres column
// like `litres`; their headers are already in i18n) and key the group total by `total` in
// periodConfigs (productionGroupConfig.columnTotals).
const LITRES_COLUMNS = [
  { id: 'session', width: 'w-[6.5rem]', render: (row) => sessionLabel(row.session), cellClassName: `${CELL} truncate text-ink-700` },
  {
    id: 'litres',
    align: 'right',
    width: 'w-[6.5rem]',
    headerClassName: `${HEAD} text-ink-900`,
    render: (row) => formatLitres(row.amount, { unit: false }),
    cellClassName: `${CELL} whitespace-nowrap text-body-strong tabular-nums text-ink-900`,
  },
];

// A drop the backend counts as significant is strong and red; anything else is quiet.
const vsAvgClass = (row) => (row.significantDrop ? 'text-body-strong text-danger-900' : 'text-body text-ink-500');

/**
 * The columns, with headers in the current language. renderActions(row) gives the ⋮ menu.
 * The first column (`lead`) holds ExpandableRow's details button.
 */
export function milkLogColumns({ renderActions }) {
  const columns = [
    { id: 'lead', width: 'w-10', cellClassName: '!pl-2 !pr-0 !py-2', headerClassName: '!pl-2 !pr-0 !py-3' },
    // `wrapFrom` is set below, once every column's `visibleFrom` is known.
    { id: 'cow', render: (row) => <CowCell row={row} wrapFrom={wrapFrom} />, showInDetails: true, renderDetail: cowLabelText, cellClassName: CELL },
    ...LITRES_COLUMNS,
    { id: 'status', visibleFrom: STATUS_FROM, width: 'w-[8.5rem]', render: (row) => <MilkStatusText status={row.status} />, cellClassName: `${CELL} truncate` },
    {
      id: 'vsAvg',
      align: 'right',
      visibleFrom: '1120px',
      width: 'w-[7rem]',
      wrapHeader: true,
      render: (row) => <span className={vsAvgClass(row)}>{formatSignedLitres(row.vsAvgLitres)}</span>,
      cellClassName: `${CELL} whitespace-nowrap tabular-nums`,
    },
    // Named for screen readers only: the ⋮ button says what it is for.
    { id: 'actions', align: 'right', width: 'w-14', render: renderActions, cellClassName: '!pl-0 !pr-3 !py-2', headerClassName: '!pl-0 !pr-3 !py-3', srOnlyHeader: true },
  ];
  // From the widest `visibleFrom` up every column shows, so the cow's name has room to wrap.
  const wrapFrom = VISIBLE_FROM[widestVisibleFrom(columns)]?.wrap ?? '';

  return columns.map(({ srOnlyHeader, ...column }) => {
    const text = copy.columns[column.id];
    return {
      ...column,
      header: srOnlyHeader ? <span className="sr-only">{text}</span> : text,
      detailLabel: text,
      headerClassName: column.headerClassName ?? HEAD,
    };
  });
}
