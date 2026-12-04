/* eslint-disable react-refresh/only-export-components */
import { Link } from 'react-router-dom';
import MilkStatusText from '../MilkStatusText';
import CowIdentityText from '../CowIdentityText';
import { VISIBLE_FROM, widestVisibleFrom } from '../../data/DataTable';
import { productionCopy as copy, sessionLabel } from '../../../i18n/production';
import { formatCowIdentity } from '../../../lib/cowIdentity';
import { formatDayLabel } from '../../../lib/dateFormat';
import { formatFarmTime, toLocalIsoDate } from '../../../lib/localDate';
import { needsAction, recordedSessions } from '../../../lib/milkRecords';
import { formatLitres, formatSignedLitres } from '../../../lib/numberFormat';
import { milkerName, personName } from '../../../lib/personName';

// The Production Log table's columns: one row per cow per farm day (BR-034), one definition per
// column for its header, its cells, the group totals under it and the row's details
// (ExpandableRow). Every value is the backend's, formatted for display; nothing is added up or
// compared here. Who milked and who recorded each session are in the row's details.
//
// Widths: the table is fixed-layout and fills its container (the window less the sidebar and
// page padding: 306 px below 1280, 322 px from 1280, at most 1278 px). Cow has no width, so it
// takes what's left; everything else is sized for its longest content in English and Kiswahili.
// Lower-priority columns show from a width up (`visibleFrom`), where Cow still keeps about
// 16rem with up to three sessions, and fold into the row's details below it: Status from
// 1024 px, the sessions from 1120 px, vs 7-day from 1280 px. Below 1280 px the Cow cell cuts a
// long name short and the details carry it in full; from 1280 px up the name wraps instead.

// Cell and header padding (over cellClass's own), shared by every column but the two narrow
// ones at the ends.
const CELL = '!px-4 !py-3';
const HEAD = '!px-4 !py-3';

// Where Status shows as a column; below it, the Cow cell carries an exception status itself.
const STATUS_FROM = 'lg';
const SESSIONS_FROM = '1120px';
const VS_AVG_FROM = 'xl';

export const cowLabel = (row) => formatCowIdentity({ cowName: row.cowName, cowTag: row.cowId });
/** The cow's full name for text that wraps: the name may wrap between words, the tag never breaks. */
export const cowLabelText = (row) => <CowIdentityText cow={{ cowName: row.cowName, cowTag: row.cowId }} />;
export const milkHistoryPath = (row) => `/operations/animal/${row.animalRefId ?? row.cowId}/milk-history`;

/**
 * Who entered a record: their name, else "Team member" for a person with no name to show
 * (BR-033), else how it arrived (`recorded_via`, BR-019), else "—".
 */
export const recordedByText = (record) => (record.recordedBy || record.recordedById != null ? personName(record.recordedBy) : '')
  || copy.recordedVia[String(record.recordedVia ?? '').toLowerCase()]
  || record.recordedVia
  || '—';

/** A moment the backend sent, as "Sun 15 Nov 2026 · 06:12" in the farm's time; '' when unreadable. */
export const farmMomentText = (value) => [formatDayLabel(toLocalIsoDate(value), { withYear: true }), formatFarmTime(value)]
  .filter(Boolean)
  .join(' · ');

/**
 * Who milked, who recorded and who verified one session's record ("Same as milker" only when the
 * backend says so; `verifiedBy` is the backend's name, null when it sends none).
 */
export const sessionPeople = (record) => ({
  milkedBy: milkerName(record.milker),
  recordedBy: record.recordedByIsMilker === true ? copy.phone.sameAsMilker : recordedByText(record),
  verifiedBy: record.verifiedBy,
});

/**
 * A session's litres as the cell and the details show them: "—" without a record, and the
 * number of records when there are duplicates (the latest is shown; the day's total counts all).
 */
export function SessionLitres({ record }) {
  if (!record) return <span className="text-ink-400">—</span>;
  return (
    <>
      {formatLitres(record.amount, { unit: false })}
      {record.recordCount > 1 && (
        <span className="ml-1 text-meta text-ink-500" title={copy.duplicates(record.recordCount)}>
          <span aria-hidden="true">×{record.recordCount}</span>
          <span className="sr-only">{copy.duplicates(record.recordCount)}</span>
        </span>
      )}
    </>
  );
}

/**
 * A row's details on the table (the phone sheet has its own sections): who milked and who
 * recorded each session it has a record for, and when and by whom it was verified, in the day's
 * order. Labels in the current language.
 */
export function milkLogDetails(row, sessionOrder) {
  return recordedSessions(row, sessionOrder).flatMap(([name, record]) => {
    const people = sessionPeople(record);
    return [
      { id: `milkedBy-${name}`, label: copy.sessionMilkedBy(sessionLabel(name)), render: () => people.milkedBy },
      { id: `recordedBy-${name}`, label: copy.sessionRecordedBy(sessionLabel(name)), render: () => people.recordedBy },
      // When and by whom it was verified, once the server says so.
      record.verifiedAt && { id: `verifiedAt-${name}`, label: copy.sessionVerifiedAt(sessionLabel(name)), render: () => farmMomentText(record.verifiedAt) },
      people.verifiedBy && { id: `verifiedBy-${name}`, label: copy.sessionVerifiedBy(sessionLabel(name)), render: () => people.verifiedBy },
    ].filter(Boolean);
  });
}

// Cut short to fit below `wrapFrom` (the width from which every column shows), with the full
// name on hover (title), while the link has keyboard focus, and in the row's details (touch
// screens can't hover); wrapped from `wrapFrom` up. The tag never breaks either way. Below
// STATUS_FROM, a status that needs action reads under the name, as on the phone cards.
function CowCell({ row, wrapFrom }) {
  const label = cowLabel(row);
  return (
    <div className="min-w-0">
      <Link
        to={milkHistoryPath(row)}
        title={label}
        className={`block min-w-0 truncate break-words ${wrapFrom} text-body-strong text-ink-900 underline-offset-2 hover:text-brand hover:underline focus-visible:whitespace-normal focus-visible:text-brand focus-visible:underline focus-visible:outline-none`}
      >
        {cowLabelText(row)}
      </Link>
      {needsAction(row.status) && (
        <div className={`mt-0.5 ${VISIBLE_FROM[STATUS_FROM].detail}`}>
          <MilkStatusText status={row.status} />
        </div>
      )}
    </div>
  );
}

// A drop the backend counts as significant is strong and red; anything else is quiet.
const vsAvgClass = (row) => (row.significantDrop ? 'text-body-strong text-danger-900' : 'text-body text-ink-500');

/**
 * The columns, with headers in the current language. `sessions` are the session names to show,
 * in the day's order (lib/milkRecords sessionColumns); renderActions(row) gives the ⋮ menu.
 * The first column (`lead`) holds ExpandableRow's details button.
 */
export function milkLogColumns({ sessions, renderActions }) {
  const columns = [
    { id: 'lead', width: 'w-10', cellClassName: '!pl-2 !pr-0 !py-2', headerClassName: '!pl-2 !pr-0 !py-3' },
    // `wrapFrom` is set below, once every column's `visibleFrom` is known.
    { id: 'cow', render: (row) => <CowCell row={row} wrapFrom={wrapFrom} />, showInDetails: true, renderDetail: cowLabelText, cellClassName: CELL },
    ...sessions.map((name) => ({
      id: `session-${name}`,
      header: sessionLabel(name),
      align: 'right',
      visibleFrom: SESSIONS_FROM,
      width: 'w-[5.5rem]',
      render: (row) => <SessionLitres record={row.sessions?.[name]} />,
      cellClassName: `${CELL} whitespace-nowrap tabular-nums text-ink-700`,
    })),
    {
      id: 'total',
      align: 'right',
      width: 'w-[6.5rem]',
      headerClassName: `${HEAD} text-ink-900`,
      render: (row) => formatLitres(row.totalLitres, { unit: false }),
      cellClassName: `${CELL} whitespace-nowrap text-body-strong tabular-nums text-ink-900`,
    },
    { id: 'status', visibleFrom: STATUS_FROM, width: 'w-[8.5rem]', render: (row) => <MilkStatusText status={row.status} />, cellClassName: `${CELL} truncate` },
    {
      id: 'vsAvg',
      align: 'right',
      visibleFrom: VS_AVG_FROM,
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
    const text = column.header ?? copy.columns[column.id];
    return {
      ...column,
      header: srOnlyHeader ? <span className="sr-only">{text}</span> : text,
      detailLabel: text,
      headerClassName: column.headerClassName ?? HEAD,
    };
  });
}
