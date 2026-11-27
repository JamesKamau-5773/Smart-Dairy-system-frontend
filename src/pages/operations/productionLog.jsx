import { useQuery } from "@tanstack/react-query";
import { useTenant } from "../../hooks/useTenant";
import { useCan } from "../../hooks/useCan";
import { CAPABILITY } from "../../lib/capabilities";
import { QUERY_KEYS } from "../../providers/QueryProvider";
import { getApiErrorMessage, productionApi, safetyApi } from "../../lib/backendApi";
import { AlertTriangle, CheckCircle, Clock, Flag, ShieldAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
import { formatLitres } from "../../lib/numberFormat";
import { formatDayLabel } from "../../lib/dateFormat";
import toast from "react-hot-toast";
import { productionCopy as copy, sessionLabel } from "../../i18n/production";
import { formatCowIdentity } from "../../lib/cowIdentity";
import { formatFarmTime, todayLocalIso, toLocalIsoDate } from '../../lib/localDate';
import { normalizeYieldRow, vsAverage } from '../../lib/milkRecords';
import { enumLabel } from '../../lib/enumLabel';
import MilkRecordRow from '../../components/operations/milkLog/MilkRecordRow';
import MilkRecordSheet from '../../components/operations/milkLog/MilkRecordSheet';
import { reportError } from '../../lib/telemetry';
import { PRODUCTION_SESSIONS, useProductionFilters } from '../../hooks/useProductionFilters';
import { cowLabel, cowLabelText, milkHistoryPath, milkLogColumns, milkLogDetails } from '../../components/operations/milkLog/milkLogColumns';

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
const EMPTY_SHEET = { title: '', subtitle: '', litres: '', vsAvg: null, details: [], primaryAction: { label: '', onClick: () => {} } };
// The rows' look; the columns themselves are in milkLogColumns.jsx.
const ROW_CLASS = 'border-b border-ink-100 bg-card text-body transition-colors hover:bg-ink-50';
// The details line up with the cow's name: past the details button's column and the cell padding.
const DETAILS_CLASS = 'pb-3 pl-14 pr-4 pt-1';

// Session filter options; labels are read when shown, so they follow the chosen language.
const SESSION_LABEL = { all: () => copy.allSessions, Morning: () => copy.sessions.morning, Midday: () => copy.sessions.afternoon, Evening: () => copy.sessions.evening };
const sessionOptions = () => PRODUCTION_SESSIONS.map((session) => [session, SESSION_LABEL[session]()]);

export default function YieldLog() {
  const { tenantId, farmId } = useTenant();
  const can = useCan();
  const canVerify = can(CAPABILITY.PRODUCTION_YIELD_VERIFY);
  const invalidateProduction = useInvalidateProduction();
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
  // the summary strip with the same params, so all three agree.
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

  // Calf feedings with the backend's totals. Under the dispositions key, so a new feeding
  // refetches it, with its own suffix because the shape differs from the plain list.
  const {
    data: calfFeedings,
    isLoading: isLoadingMilkDispositions,
    error: milkDispositionsError,
  } = useQuery({
    queryKey: [...QUERY_KEYS.MILK_DISPOSITIONS(tenantId, farmId), 'with-totals'],
    queryFn: () => productionApi.listMilkDispositionsWithTotals(),
    enabled: !!tenantId && !!farmId,
  });

  const milkRows = useMemo(() => {
    if (!Array.isArray(yieldRowsRaw)) {
      if (yieldRowsRaw !== undefined) {
        logDevWarning('Expected yield rows array but received different payload shape.', { payloadType: typeof yieldRowsRaw, payload: yieldRowsRaw });
      }
      return [];
    }
    return yieldRowsRaw.map(normalizeYieldRow);
  }, [yieldRowsRaw]);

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

  const openCreateLog = () => {
    setFastLogMode('create');
    setSelectedRecord(null);
    setFastLogInitialDate(chosenDay || todayLocalIso());
    setShowFastLog(true);
  };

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

  const handleDeleteFromTable = async (row) => {
    const confirmed = await confirmation.confirm({
      title: copy.deleteTitle,
      message: copy.deleteMessage(cowLabel(row)),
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

  const handleVerifyEntry = async (row) => {
    try {
      await productionApi.verifyYield(row.id);
      handleFastLogSaved(row.animalRefId);
    } catch (error) {
      reportError(error, { where: 'productionLog.verify' });
      toast.error(getApiErrorMessage(error, copy.verifyFailed));
    }
  };

  const actionsMenu = (row, size = 'h-8 w-8') => (
    <OverflowMenu
      label={copy.actionsFor(cowLabel(row))}
      size={size}
      items={[
        canVerify && row.status !== 'Verified' && { key: 'verify', label: copy.verify, onSelect: () => handleVerifyEntry(row) },
        { key: 'edit', label: copy.edit, onSelect: () => openEditLog(row) },
        { key: 'delete', label: copy.delete, tone: 'danger', onSelect: () => handleDeleteFromTable(row) },
      ]}
    />
  );

  // The table: one row per milking record, as the backend sends it; the day group above it
  // carries the date. Who milked and recorded are in every row's details, with the
  // lower-priority columns on narrower screens.
  const columns = milkLogColumns({
    renderActions: (row) => <div className="inline-flex text-ink-400 hover:text-brand">{actionsMenu(row)}</div>,
  });
  const recordDetails = milkLogDetails();
  const renderRow = (row) => (
    <ExpandableRow
      key={row.id}
      columns={columns}
      details={recordDetails}
      row={row}
      toggleColumnId="lead"
      toggleLabel={copy.detailsFor(cowLabel(row))}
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

  const renderCard = (row) => {
    const litresText = formatLitres(row.amount, { unit: false });
    const time = formatFarmTime(row.timestamp);
    const session = sessionLabel(row.session);
    const exception = row.status && row.status !== 'Verified' ? statusText(row.status) : null;
    return (
      <MilkRecordRow
        key={row.id}
        cow={cowLabel(row)}
        meta={[session, time].filter(Boolean).join(' · ')}
        litres={formatLitres(row.amount)}
        vsAvg={vsAverage(row.vsAvgLitres)}
        significantDrop={row.significantDrop}
        status={row.status}
        statusLabel={statusText(row.status)}
        ariaLabel={phoneCopy.rowLabel({
          cow: [row.cowName, row.cowId].filter(Boolean).join(' ') || formatCowIdentity({}),
          litres: litresText,
          session,
          time,
          status: exception,
        })}
        onOpen={() => setSheetRecordId(row.id)}
      />
    );
  };

  const STATUS_ICON = { Verified: CheckCircle, Pending: Clock, Flagged: Flag, Isolated: ShieldAlert };
  const sheetProps = sheetRecord && (() => {
    const row = sheetRecord;
    const time = formatFarmTime(row.timestamp);
    const recordedAtDay = row.recordedAt ? toLocalIsoDate(row.recordedAt) : null;
    return {
      title: cowLabel(row),
      subtitle: [row.day ? formatDayLabel(row.day, { withYear: true }) : null, sessionLabel(row.session), time].filter(Boolean).join(' · '),
      litres: formatLitres(row.amount),
      vsAvg: vsAverage(row.vsAvgLitres),
      significantDrop: row.significantDrop,
      averageText: row.avgLitres == null ? null : phoneCopy.vsAvg(formatLitres(row.avgLitres)),
      details: [
        // The cow's full name: the title above it, and the card, may cut it short.
        { key: 'cow', label: copy.columns.cow, value: cowLabelText(row) },
        { key: 'status', label: phoneCopy.status, value: statusText(row.status), icon: STATUS_ICON[row.status] },
        { key: 'session', label: phoneCopy.sessionLabel, value: sessionLabel(row.session) },
        // Who milked and who recorded, as in the table rows' details.
        ...recordDetails.map((detail) => ({ key: detail.id, label: detail.label, value: detail.render(row) })),
        // TODO(BR-029): shown once the backend sends `recorded_at`.
        row.recordedAt && { key: 'recordedAt', label: phoneCopy.recordedAt, value: [formatDayLabel(recordedAtDay, { withYear: true }), formatFarmTime(row.recordedAt)].filter(Boolean).join(' · ') },
      ].filter(Boolean),
      // The ⋮ menu's actions, with the same handlers and permission check.
      primaryAction: { label: phoneCopy.editRecord, onClick: () => { closeSheet(); openEditLog(row); } },
      secondaryActions: [
        canVerify && row.status !== 'Verified' && { key: 'verify', label: phoneCopy.verify, onClick: () => handleVerifyEntry(row) },
        { key: 'history', label: phoneCopy.history, to: milkHistoryPath(row) },
      ].filter(Boolean),
      destructiveAction: { label: phoneCopy.deleteRecord, onClick: () => { closeSheet(); handleDeleteFromTable(row); } },
    };
  })();

  const hasMilkRowsToShow = yieldRows.loadState === 'ready' || yieldRows.loadState === 'stale';
  const totalRecords = yieldTotals.data?.totalRecords ?? null;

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
        records={(calfFeedings?.items ?? []).slice(0, 5)}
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
        resultsSummary={hasMilkRowsToShow && <p role="status" className="m-0">{copy.showing(milkRows.length, totalRecords)}</p>}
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
          today={yieldRows.farmToday}
          rowsLabel={copy.rowsLabel}
          empty={emptyMessage}
        />
        <MilkRecordSheet open={Boolean(sheetProps)} onClose={closeSheet} labels={{ close: phoneCopy.close, yield: phoneCopy.yield }} {...(sheetProps ?? EMPTY_SHEET)} />
      </section>
    </div>
  );
}
