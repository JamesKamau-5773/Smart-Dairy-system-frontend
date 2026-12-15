import { useQuery } from "@tanstack/react-query";
import { useTenant } from "../../hooks/useTenant";
import { useCan } from "../../hooks/useCan";
import { CAPABILITY } from "../../lib/capabilities";
import { QUERY_KEYS } from "../../providers/QueryProvider";
import { getApiErrorMessage, productionApi, safetyApi } from "../../lib/backendApi";
import { AlertTriangle, CheckCircle, Clock, Flag, ShieldAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import FastMilkLog from "../../components/operations/FastMilkLog";
import QueuedMilkEntries from "../../components/operations/QueuedMilkEntries";
import CalfMilkFeedModal from "../../components/operations/CalfMilkFeedModal";
import RecentCalfFeedings from "../../components/operations/RecentCalfFeedings";
import Confirmation, { useConfirmation } from "../../components/ui/Confirmation";
import ProductionLogHeader from "../../components/operations/ProductionLogHeader";
import ProductionSummaryTiles from "../../components/operations/ProductionSummaryTiles";
import { SURFACE } from "../../components/data/surface";
import GroupedDataTable from "../../components/data/GroupedDataTable";
import ExpandableRow from "../../components/data/ExpandableRow";
import { Toolbar, ToolbarSearch, ToolbarSelect } from "../../components/data/Toolbar";
import FilterPanel from "../../components/data/FilterPanel";
import OverflowMenu from "../../components/ui/OverflowMenu";
import ToolbarDateRange from "../../components/data/ToolbarDateRange";
import { productionGroupConfig } from "../../components/periods/periodConfigs";
import { useInvalidateProduction } from "../../hooks/usePeriodTotals";
import { useProductionData } from "../../hooks/useProductionData";
import { useVerifyMilkRecord } from "../../hooks/useVerifyMilkRecord";
import { formatLitres } from "../../lib/numberFormat";
import { formatDayLabel } from "../../lib/dateFormat";
import toast from "react-hot-toast";
import { productionCopy as copy, sessionLabel } from "../../i18n/production";
import { formatCowIdentity } from "../../lib/cowIdentity";
import { formatFarmTime, todayLocalIso } from '../../lib/localDate';
import { normalizeDailyYieldRow, recordedSessions, sessionColumns, vsAverage } from '../../lib/milkRecords';
import { farmMilkingSessions, MILKING_SESSIONS } from '../../lib/milkingSessions';
import { enumLabel } from '../../lib/enumLabel';
import MilkRecordRow from '../../components/operations/milkLog/MilkRecordRow';
import MilkRecordSheet from '../../components/operations/milkLog/MilkRecordSheet';
import { reportError } from '../../lib/telemetry';
import { PRODUCTION_SESSIONS, useProductionFilters } from '../../hooks/useProductionFilters';
import { cowLabel, cowLabelText, farmMomentText, milkHistoryPath, milkLogColumns, milkLogDetails, SessionLitres, sessionPeople } from '../../components/operations/milkLog/milkLogColumns';

function isDevEnvironment() {
  return Boolean(import.meta.env?.DEV);
}

function logDevWarning(message, details) {
  if (!isDevEnvironment()) return;
  console.warn(`[productionLog] ${message}`, details);
}

function logDevError(message, details) {
  if (!isDevEnvironment()) return;
  console.error(`[productionLog] ${message}`, details);
}

const getBucket = (row) => row.bucket;
// The sheet's props while closed (it renders nothing then).
const EMPTY_SHEET = { title: '', subtitle: '', litres: '', vsAvg: null, details: [], sections: [], links: [] };
// The rows' look; the columns themselves are in milkLogColumns.jsx.
const ROW_CLASS = 'border-b border-ink-100 bg-card text-body transition-colors hover:bg-ink-50';
// The details line up with the cow's name: past the details button's column and the cell padding.
const DETAILS_CLASS = 'pb-3 pl-14 pr-4 pt-1';
// How many of the newest calf feedings the page shows (the backend sends only these).
const RECENT_CALF_FEEDINGS = 5;

// Session filter options; labels are read when shown, so they follow the chosen language.
const SESSION_LABEL = { all: () => copy.allSessions, Morning: () => copy.sessions.morning, Midday: () => copy.sessions.afternoon, Evening: () => copy.sessions.evening };
const sessionOptions = () => PRODUCTION_SESSIONS.map((session) => [session, SESSION_LABEL[session]()]);

export default function YieldLog() {
  const { tenantId, farmId } = useTenant();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const can = useCan();
  const canVerify = can(CAPABILITY.PRODUCTION_YIELD_VERIFY);
  const invalidateProduction = useInvalidateProduction();
  const { verify, isVerifying } = useVerifyMilkRecord();
  const queryClient = useQueryClient();
  const [showFastLog, setShowFastLog] = useState(false);
  const [showCalfMilkFeed, setShowCalfMilkFeed] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [fastLogInitialDate, setFastLogInitialDate] = useState('');
  const [fastLogMode, setFastLogMode] = useState('create');
  const confirmation = useConfirmation();
  // The filters live in the address (useProductionFilters, on the shared useFilterState).
  const filters = useProductionFilters({ today: todayLocalIso() });

  // Every filter runs on the server, and one hook requests the rows, the group totals and
  // the summary strip with the same params, so all three agree. The rows come a month at a
  // time (newest first, an older month when it is opened); the hook decides what to read.
  // The table and the strip open on the current year, 1 Jan to today (as on the Ledger); a
  // range in the address replaces it, and removing that range goes back to the year.
  const chosenDay = filters.chosenDay;
  const { rows: yieldRows, totals: yieldTotals, groupTotals, summary: productionSummary } = useProductionData({
    filters: filters.query,
    range: filters.range,
  });
  const summary = productionSummary.data;
  const yieldRowsRaw = yieldRows.data;
  const yieldRowsError = yieldRows.error;
  const hasYieldRowsError = yieldRows.isError;

  // The newest calf feedings, with the backend's totals for every feeding (BR-049: `count` and
  // `total_liters` cover all of them, whatever `limit`). Under the dispositions key, so a new
  // feeding refetches it, with its own suffix because the shape differs from the plain list.
  const {
    data: calfFeedings,
    isLoading: isLoadingMilkDispositions,
    error: milkDispositionsError,
  } = useQuery({
    queryKey: [...QUERY_KEYS.MILK_DISPOSITIONS(tenantId, farmId), 'with-totals', RECENT_CALF_FEEDINGS],
    queryFn: () => productionApi.listMilkDispositionsWithTotals({ limit: RECENT_CALF_FEEDINGS }),
    enabled: !!tenantId && !!farmId,
  });

  const milkRows = useMemo(() => {
    if (!Array.isArray(yieldRowsRaw)) {
      if (yieldRowsRaw !== undefined) {
        logDevWarning('Expected yield rows array but received different payload shape.', { payloadType: typeof yieldRowsRaw, payload: yieldRowsRaw });
      }
      return [];
    }
    return yieldRowsRaw.map(normalizeDailyYieldRow);
  }, [yieldRowsRaw]);
  // The session columns, in the day's order: the farm's milking sessions, then any other session
  // with a record in the range (the backend's counts) or on a listed day (BR-034).
  const farmSessions = farmMilkingSessions(currentUser);
  const { sessionsWithRecords } = yieldRows;
  const sessionOrder = useMemo(
    () => sessionColumns([...farmSessions, ...sessionsWithRecords], milkRows, MILKING_SESSIONS),
    [farmSessions, sessionsWithRecords, milkRows],
  );

  useEffect(() => {
    if (!hasYieldRowsError) return;

    logDevError('Failed to load production yield rows.', {
      tenantId,
      farmId,
      error: {
        message: yieldRowsError?.message,
        status: yieldRowsError?.response?.status,
        statusText: yieldRowsError?.response?.statusText,
        data: yieldRowsError?.response?.data,
      },
    });
  }, [hasYieldRowsError, yieldRowsError, tenantId, farmId]);

  const hasActiveFilters = filters.activeCount > 0;
  const groupsUnavailable = groupTotals.loadState === 'error' || groupTotals.loadState === 'offline';


  // Integrated Safety Check: Fetching active medical withdrawals
  const {
    data: hardlocksRaw,
    error: hardlocksError,
    isError: hasHardlocksError,
  } = useQuery({
    queryKey: QUERY_KEYS.HARDLOCKS(tenantId, farmId),
    queryFn: () => safetyApi.activeHardlocks(),
  });

  const hardlocks = Array.isArray(hardlocksRaw)
    ? hardlocksRaw
    : Array.isArray(hardlocksRaw?.items)
      ? hardlocksRaw.items
      : Array.isArray(hardlocksRaw?.data)
        ? hardlocksRaw.data
        : [];

  useEffect(() => {
    if (!hasHardlocksError) return;

    logDevError('Failed to load active hardlocks.', {
      tenantId,
      farmId,
      queryKey: QUERY_KEYS.HARDLOCKS(tenantId, farmId),
      error: {
        message: hardlocksError?.message,
        status: hardlocksError?.response?.status,
        statusText: hardlocksError?.response?.statusText,
        data: hardlocksError?.response?.data,
      },
    });
  }, [hasHardlocksError, hardlocksError, tenantId, farmId]);

  // After any write, the rows and every total are refetched from the server.
  const handleFastLogSaved = (animalRefId) => {
    invalidateProduction();
    if (animalRefId) {
      queryClient.invalidateQueries({ queryKey: ['milk-history', tenantId, farmId, animalRefId] });
    }
  };

  // New milk is recorded a whole milking at a time, on the chosen day (ClerkEntry); the form
  // below stays for editing one record.
  const openCreateLog = () => navigate(`/operations/clerk?date=${chosenDay || todayLocalIso()}`);

  const milkFirstTimeEmpty = (
    <div className="flex flex-col items-center gap-3">
      <p>{copy.emptyFirst}</p>
      <button type="button" onClick={() => openCreateLog()} className="btn-command">{copy.recordFirst}</button>
    </div>
  );
  const emptyMessage = hasActiveFilters ? (
    <div className="flex flex-col items-center gap-2">
      <p>{copy.emptyFiltered}</p>
      <button type="button" onClick={filters.reset} className="inline-flex min-h-11 items-center px-2 text-control text-brand underline underline-offset-2">
        {copy.clearFilters}
      </button>
    </div>
  ) : milkFirstTimeEmpty;

  const openEditLog = (row) => {
    setFastLogMode('edit');
    setSelectedRecord(row);
    setFastLogInitialDate('');
    setShowFastLog(true);
  };

  const handleLogSave = (savedRecord) => {
    const animalRefId = savedRecord?.animal_id || savedRecord?.animalId || savedRecord?.cow_id || savedRecord?.cowId || selectedRecord?.animalRefId || selectedRecord?.cowId || null;
    handleFastLogSaved(animalRefId);
  };

  const handleLogDelete = (deletedRecord) => {
    handleFastLogSaved(deletedRecord?.animalRefId || selectedRecord?.animalRefId);
  };

  // Edit, verify and delete act on one session's record (with duplicates, the latest one).
  const handleDeleteFromTable = async (row) => {
    const confirmed = await confirmation.confirm({
      title: copy.deleteTitle,
      message: copy.deleteMessage([cowLabel(row), sessionLabel(row.session)].join(', ')),
      confirmText: copy.delete,
      type: 'danger',
    });
    if (!confirmed) return;

    try {
      await productionApi.deleteYield(row.id);
      handleFastLogSaved(row.animalRefId);
      toast.success(copy.deleted);
    } catch (error) {
      reportError(error, { where: 'productionLog.delete' });
      toast.error(getApiErrorMessage(error, copy.deleteFailed));
    }
  };

  // Each recorded session's actions, with the session in the label ("Verify Morning"), then the
  // cow's milk history. The same handlers and permission check on the table and the phone sheet.
  const sessionActions = (row, record, name) => {
    const session = sessionLabel(name);
    return {
      verify: canVerify && record.status !== 'Verified' ? { key: `verify-${name}`, label: copy.verifySession(session), run: () => verify({ id: record.id }) } : null,
      edit: { key: `edit-${name}`, label: copy.editSession(session), run: () => openEditLog(record) },
      remove: { key: `delete-${name}`, label: copy.deleteSession(session), run: () => handleDeleteFromTable(record) },
    };
  };

  // A cow-day with a session being verified is busy until the server's answer is back.
  const isRowBusy = (row) => recordedSessions(row, sessionOrder).some(([, record]) => isVerifying(record.id));

  const actionsMenu = (row, size = 'h-8 w-8') => (
    <OverflowMenu
      label={copy.actionsFor(cowLabel(row))}
      size={size}
      disabled={isRowBusy(row)}
      items={[
        ...recordedSessions(row, sessionOrder).flatMap(([name, record]) => {
          const actions = sessionActions(row, record, name);
          return [actions.verify, actions.edit, { ...actions.remove, tone: 'danger' }]
            .filter(Boolean)
            .map(({ run, ...item }) => ({ ...item, onSelect: run }));
        }),
        { key: 'history', label: copy.phone.history, onSelect: () => navigate(milkHistoryPath(row)) },
      ]}
    />
  );

  // The table: one row per cow per farm day (BR-034), a column per session; the day group above
  // it carries the date. Who milked and recorded each session are in the row's details, with the
  // lower-priority columns on narrower screens.
  const columns = milkLogColumns({
    sessions: sessionOrder,
    renderActions: (row) => <div className="inline-flex text-ink-400 hover:text-brand">{actionsMenu(row)}</div>,
  });
  const renderRow = (row) => (
    <ExpandableRow
      key={row.id}
      columns={columns}
      details={milkLogDetails(row, sessionOrder)}
      row={row}
      toggleColumnId="lead"
      toggleLabel={copy.detailsFor(cowLabel(row))}
      busy={isRowBusy(row)}
      className={ROW_CLASS}
      detailsClassName={DETAILS_CLASS}
    />
  );

  // ── Phones: the same Year → Month → Day groups and backend totals, one card per record,
  // each opening a details sheet. Everything shown is the backend's: the farm day
  // (`bucket.day`), session, status, litres and the change against the cow's average. "Today"
  // is the farm's date (its timezone from the backend), never the browser's UTC date.
  const phoneCopy = copy.phone;
  const [sheetRecordId, setSheetRecordId] = useState(null);
  const sheetRecord = sheetRecordId == null ? null : milkRows.find((row) => row.id === sheetRecordId) ?? null;
  const closeSheet = () => setSheetRecordId(null);

  const statusText = (status) => (status ? enumLabel(copy.statuses, status) : '—');

  // "Morning 6.0 · Evening 5.5": each recorded session's litres, in the day's order.
  const sessionsText = (row) => recordedSessions(row, sessionOrder)
    .map(([name, record]) => `${sessionLabel(name)} ${formatLitres(record.amount, { unit: false })}`)
    .join(' · ');

  const renderCard = (row) => {
    const exception = row.status && row.status !== 'Verified' ? statusText(row.status) : null;
    const meta = sessionsText(row);
    return (
      <MilkRecordRow
        key={row.id}
        cow={cowLabel(row)}
        meta={meta}
        litres={formatLitres(row.totalLitres)}
        vsAvg={vsAverage(row.vsAvgLitres)}
        significantDrop={row.significantDrop}
        status={row.status}
        statusLabel={statusText(row.status)}
        ariaLabel={phoneCopy.rowLabel({
          cow: [row.cowName, row.cowId].filter(Boolean).join(' ') || formatCowIdentity({}),
          litres: formatLitres(row.totalLitres, { unit: false }),
          sessions: meta,
          status: exception,
        })}
        busy={isRowBusy(row)}
        onOpen={() => setSheetRecordId(row.id)}
      />
    );
  };

  const STATUS_ICON = { Verified: CheckCircle, Pending: Clock, Flagged: Flag, Isolated: ShieldAlert };
  const sheetProps = sheetRecord && (() => {
    const row = sheetRecord;
    return {
      title: cowLabel(row),
      subtitle: row.day ? formatDayLabel(row.day, { withYear: true }) : '',
      litres: formatLitres(row.totalLitres),
      vsAvg: vsAverage(row.vsAvgLitres),
      significantDrop: row.significantDrop,
      averageText: row.avgLitres == null ? null : phoneCopy.vsAvg(formatLitres(row.avgLitres)),
      details: [
        // The cow's full name: the title above it, and the card, may cut it short.
        { key: 'cow', label: copy.columns.cow, value: cowLabelText(row) },
        { key: 'status', label: phoneCopy.status, value: statusText(row.status), icon: STATUS_ICON[row.status] },
      ],
      // One section per recorded session, with that session's record and its actions.
      sections: recordedSessions(row, sessionOrder).map(([name, record]) => {
        const actions = sessionActions(row, record, name);
        const people = sessionPeople(record);
        const close = (run) => () => { closeSheet(); run(); };
        return {
          key: name,
          title: phoneCopy.sheetSessionTitle(sessionLabel(name), formatFarmTime(record.timestamp)),
          details: [
            { key: 'litres', label: phoneCopy.litres, value: <SessionLitres record={record} /> },
            { key: 'status', label: phoneCopy.status, value: statusText(record.status), icon: STATUS_ICON[record.status] },
            { key: 'milkedBy', label: phoneCopy.milkedBy, value: people.milkedBy },
            { key: 'recordedBy', label: phoneCopy.recordedBy, value: people.recordedBy },
            // TODO(BR-029): shown once the backend sends `recorded_at`.
            record.recordedAt && { key: 'recordedAt', label: phoneCopy.recordedAt, value: farmMomentText(record.recordedAt) },
            // From the server only.
            record.verifiedAt && { key: 'verifiedAt', label: phoneCopy.verifiedAt, value: farmMomentText(record.verifiedAt) },
            people.verifiedBy && { key: 'verifiedBy', label: phoneCopy.verifiedBy, value: people.verifiedBy },
          ].filter(Boolean),
          actions: [
            { key: actions.edit.key, label: actions.edit.label, onClick: close(actions.edit.run), primary: true },
            actions.verify && { key: actions.verify.key, label: actions.verify.label, onClick: actions.verify.run },
          ].filter(Boolean),
          destructiveAction: { label: actions.remove.label, onClick: close(actions.remove.run) },
        };
      }),
      links: [{ key: 'history', label: phoneCopy.history, to: milkHistoryPath(row) }],
    };
  })();

  const hasMilkRowsToShow = yieldRows.loadState === 'ready' || yieldRows.loadState === 'stale';

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Confirmation {...confirmation} />
      <ProductionLogHeader onRecordMilk={openCreateLog} onFeedCalf={() => setShowCalfMilkFeed(true)} />

      <ProductionSummaryTiles
        litres={summary?.current?.litres ?? null}
        litresLoading={productionSummary.loadState === 'loading'}
        counts={yieldTotals.data}
        countsLoading={yieldTotals.loadState === 'loading'}
      />

      {showFastLog && (
        <FastMilkLog
          mode={fastLogMode}
          record={selectedRecord}
          initialDate={fastLogInitialDate}
          onClose={() => setShowFastLog(false)}
          onSaveSuccess={handleLogSave}
          onDeleteSuccess={handleLogDelete}
        />
      )}

      <CalfMilkFeedModal
        isOpen={showCalfMilkFeed}
        onClose={() => setShowCalfMilkFeed(false)}
        initialDate={chosenDay}
      />

      <RecentCalfFeedings
        records={calfFeedings?.items ?? []}
        count={calfFeedings?.count ?? null}
        totalLitres={calfFeedings?.totalLitres ?? null}
        isLoading={isLoadingMilkDispositions}
        error={milkDispositionsError}
        viewAllHref="/operations/milk-usage"
      />

      {hardlocks?.length > 0 && (
        <div role="status" className={`${SURFACE} flex items-start gap-3 p-3 sm:p-4`}>
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-brand-dark" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-body-strong text-ink">{copy.medicineTitle}</p>
            <p className="mt-0.5 text-meta text-ink-muted">{copy.medicineMessage(hardlocks.length)}</p>
          </div>
        </div>
      )}

      <QueuedMilkEntries />

      <FilterPanel
        title={copy.filtersTitle}
        activeCount={filters.activeCount}
        onReset={filters.reset}
        resultsSummary={hasMilkRowsToShow && <p role="status" className="m-0">{copy.showing(milkRows.length, yieldRows.total)}</p>}
      >
        <Toolbar>
          <ToolbarSearch label={copy.searchLabel} value={filters.values.cowId} onChange={filters.setSearch} placeholder={copy.searchPlaceholder} />
          <ToolbarSelect label={copy.session} value={filters.values.session} onChange={filters.setSession} options={sessionOptions()} />
          <ToolbarDateRange range={filters.range} onChange={filters.setRange} maxDate={todayLocalIso()} />
        </Toolbar>
      </FilterPanel>

      <section aria-label={copy.sectionLabel} className="flex flex-col overflow-clip rounded-xl border border-ink/10 bg-card shadow-sm md:overflow-hidden">
        {/* A table that fits its container from md up; cards below it. */}
        <GroupedDataTable
          columns={columns}
          rows={milkRows}
          getBucket={getBucket}
          groups={groupTotals.data}
          groupsUnavailable={groupsUnavailable}
          onRetryGroups={groupTotals.refetch}
          config={productionGroupConfig}
          renderRow={renderRow}
          renderCard={renderCard}
          tableFrom="md"
          headerVariant="neutral"
          loadState={yieldRows.loadState}
          error={yieldRowsError}
          onRetry={yieldRows.refetch}
          onOpenChange={yieldRows.showGroups}
          groupStates={yieldRows.monthStates}
          today={yieldRows.farmToday}
          rowsLabel={copy.rowsLabel}
          empty={emptyMessage}
        />
        <MilkRecordSheet open={Boolean(sheetProps)} onClose={closeSheet} labels={{ close: phoneCopy.close, yield: phoneCopy.dayTotal }} {...(sheetProps ?? EMPTY_SHEET)} />
      </section>
    </div>
  );
}
