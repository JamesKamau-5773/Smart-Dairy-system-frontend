// Milk records on the Production Log: the API row mapped for display, and how the phone cards
// show the change against the average and the status. Display only: litres are formatted,
// never added up; the date, session, status and the change against the cow's average are the
// backend's.
import { toLocalIsoDate } from './localDate';
import { toLitresText } from './numberFormat';

const AMOUNT_FIELD_CANDIDATES = [
  // `litres` is the daily list's session entry (BR-034); `amount` the milk list's.
  'litres', 'amount', 'volume', 'liters', 'milk_volume', 'milkVolume', 'yield_amount', 'yieldAmount',
  'volume_liters', 'volumeLiters', 'quantity', 'qty', 'amount_liters', 'amountLiters',
  'quantity_liters', 'quantityLiters', 'milk_amount', 'milkAmount', 'produced_liters', 'producedLiters',
];

function logDevWarning(message, details) {
  if (!import.meta.env?.DEV) return;
  console.warn(`[productionLog] ${message}`, details);
}

function extractAmountCandidate(row) {
  if (!row || typeof row !== 'object') return { value: null, key: null, found: false };
  for (const key of AMOUNT_FIELD_CANDIDATES) {
    if (row[key] !== undefined && row[key] !== null && `${row[key]}`.trim() !== '') {
      return { value: row[key], key, found: true };
    }
  }
  return { value: null, key: null, found: false };
}

const BACKEND_STATUS_MAP = {
  RECORDED: 'Pending',
  PENDING: 'Pending',
  VERIFIED: 'Verified',
  FLAGGED: 'Flagged',
  ISOLATED: 'Isolated',
};

// A record without a status shows "—": the backend decides it, the page never assumes one.
function normalizeStatus(raw) {
  if (!raw) return null;
  return BACKEND_STATUS_MAP[String(raw).toUpperCase()] ?? raw;
}

const booleanOrNull = (value) => (value === true || value === false ? value : null);

/** Maps a yield record from the API to what the page shows. */
export function normalizeYieldRow(row) {
  const amountCandidate = extractAmountCandidate(row);
  const timestamp = row?.timestamp ?? row?.createdAt ?? row?.created_at ?? null;

  if (!amountCandidate.found) {
    logDevWarning('Yield row missing expected amount field.', {
      rowId: row?.id ?? row?.yield_id ?? row?.recordId ?? null,
      knownAmountKeys: AMOUNT_FIELD_CANDIDATES,
      receivedKeys: row && typeof row === 'object' ? Object.keys(row) : [],
      row,
    });
  }

  return {
    id: row?.id ?? row?.yield_id ?? row?.recordId,
    bucket: row?.bucket ?? null,
    // The farm-local day the backend files the record under (its `bucket.day`).
    day: row?.bucket?.day ?? null,
    date: row?.date ?? row?.milkingDate ?? row?.milking_date ?? row?.entry_date ?? (timestamp ? toLocalIsoDate(timestamp) : null),
    time: timestamp ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (row?.time ?? null),
    timestamp,
    // Who milked; null when no milker was recorded (BR-033: never the person who entered it).
    milker: row?.milker_name ?? null,
    // The employee chosen as milker, or null when the person who entered it milked.
    milkerId: row?.milker_id ?? null,
    animalRefId: row?.cow_tag ?? row?.cowTag ?? row?.animal_id ?? row?.animalId ?? row?.cow_id ?? row?.cowId ?? row?.cow ?? null,
    cowId: row?.cow_tag ?? row?.cowTag ?? row?.cowId ?? row?.cow_id ?? row?.animal_id ?? '',
    cowName: row?.cowName ?? row?.cow_name ?? row?.animal_name ?? row?.animalName ?? row?.name ?? '',
    amount: amountCandidate.value,
    session: row?.session ?? row?.milking_session ?? row?.milkingSession ?? null,
    status: normalizeStatus(row?.status),
    // This record's litres against the cow's 7-day average for the same session, the average
    // itself, and whether the backend counts it as a significant drop (BR-026). "—" when not sent.
    vsAvgLitres: row?.vs_avg_litres ?? null,
    avgLitres: row?.avg_litres ?? null,
    significantDrop: row?.significant_drop === true,
    // Who entered the record (a person) or how (`recorded_via`) (BR-019).
    recordedBy: row?.recorded_by_name ?? null,
    recordedById: row?.recorded_by ?? null,
    recordedVia: row?.recorded_via ?? null,
    // TODO(BR-029): whether the person who entered it is the milker, and when it was entered.
    // Null until sent: the page shows the recorder, and no "Recorded at" line.
    recordedByIsMilker: booleanOrNull(row?.recorded_by_is_milker),
    recordedAt: row?.recorded_at ?? null,
    // When and by whom it was verified, from the server only (never set on this phone); null
    // until then, and the name null when the verifier has no real name (BR-047, BR-033).
    verifiedAt: row?.verified_at ?? null,
    verifiedBy: row?.verified_by_name ?? null,
  };
}

/** A cow-day's key in /production/yield/daily: the backend's `key`, else its day and cow. */
export const dailyRowKey = (item) => item?.key ?? `${item?.day}|${item?.cow_id}`;

/**
 * One cow's farm day from GET /production/yield/daily (BR-034), mapped for display. Each session
 * is that session's record, mapped as a milk-list row (for verify, edit and delete by its `id`),
 * with `recordCount` (more than 1 for duplicates saved before they were refused: the entry is the
 * latest, the day's total counts them all); null when the session has no record. Every figure,
 * the day's status and its change against the cow's average are the backend's.
 *
 * The cow, the bucket and the milking date the edit form and delete read are the day's when the
 * entry leaves them out (BR-048's slim entry); the entry's own win while it sends them.
 */
export function normalizeDailyYieldRow(item) {
  const fromDay = { cow_id: item?.cow_id, cow_tag: item?.cow_tag, cow_name: item?.cow_name, bucket: item?.bucket, milkingDate: item?.day };
  const sessions = Object.fromEntries(Object.entries(item?.sessions ?? {}).map(([name, entry]) => [
    name,
    entry ? { ...normalizeYieldRow({ ...fromDay, ...entry, session: entry.session ?? name }), recordCount: Number(entry.record_count) || 1 } : null,
  ]));
  return {
    id: dailyRowKey(item),
    day: item?.day ?? item?.bucket?.day ?? null,
    bucket: item?.bucket ?? null,
    cowId: item?.cow_tag ?? '',
    cowName: item?.cow_name ?? '',
    animalRefId: item?.cow_tag ?? item?.cow_id ?? null,
    sessions,
    totalLitres: item?.total_litres ?? null,
    avgLitres: item?.avg_litres ?? null,
    vsAvgLitres: item?.vs_avg_litres ?? null,
    significantDrop: item?.significant_drop === true,
    status: normalizeStatus(item?.status),
  };
}

/** The day's recorded sessions, in `sessionOrder`: `[[name, record], …]`. */
export const recordedSessions = (row, sessionOrder) => sessionOrder
  .filter((name) => row.sessions?.[name])
  .map((name) => [name, row.sessions[name]]);

/**
 * The milk list's session columns, in the day's order: the farm's sessions (the session's
 * `milking_sessions`, BR-034), then any other session a listed day has a record for (JSON keys
 * carry no order, so the order comes from `dayOrder`, never from the rows).
 */
export function sessionColumns(farmSessions, rows, dayOrder) {
  const seen = new Set(farmSessions);
  rows.forEach((row) => Object.entries(row.sessions ?? {}).forEach(([name, record]) => { if (record) seen.add(name); }));
  const known = dayOrder.filter((name) => seen.has(name));
  return [...known, ...[...seen].filter((name) => !dayOrder.includes(name))];
}

/**
 * The backend's change against the cow's average, for display: `{ direction, litres }` with
 * direction "down", "up" or "level" and the size as "0.9 L" (its digits as sent), or null
 * when the backend sent none.
 */
export function vsAverage(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const text = String(value).trim().replace(/^−/, '-');
  const number = Number(text);
  if (!Number.isFinite(number)) return null;
  return { direction: number < 0 ? 'down' : number > 0 ? 'up' : 'level', litres: `${toLitresText(text.replace(/^[-+]/, ''))} L` };
}

/** A status that needs someone to act: flagged, or milk kept apart. */
export const needsAction = (status) => status === 'Flagged' || status === 'Isolated';

/** How a status stands out on the phone list: only exceptions get a badge. */
export function statusEmphasis(status) {
  if (needsAction(status)) return 'solid';
  if (status === 'Pending') return 'outline';
  return null;
}
