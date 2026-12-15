// Calendar dates as the farm sees them. `toISOString()` gives the UTC date,
// which in Nairobi (UTC+3) is still "yesterday" until 03:00, so a feeding or
// milking recorded early in the morning would land on the wrong day.

// toISOString() of the moment shifted by the device's offset reads as local time.
const asLocalIso = (now) => new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString();

// The farm's timezone from the backend (`/auth/me` → `farm_timezone`, one setting for
// the whole app). Until it's known, dates follow the device.
let farmTimeZone = null;
let farmDateFormat = null;

/** Called by the session when the backend reports the farm's IANA timezone. */
export function setFarmTimeZone(timeZone) {
  if (!timeZone || timeZone === farmTimeZone) return;
  try {
    // en-CA formats dates as YYYY-MM-DD.
    farmDateFormat = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    farmTimeZone = timeZone;
  } catch {
    // Unknown zone name: keep following the device rather than guess.
  }
}

/**
 * The farm calendar day (YYYY-MM-DD) a moment falls on, in the farm's timezone from the backend
 * (the device's until it is known); null when it can't be read. Formatting only: for showing a
 * backend instant such as a subscription's period end as the day the farm sees.
 */
export function farmCalendarDate(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return farmDateFormat ? farmDateFormat.format(date) : asLocalIso(date).slice(0, 10);
}

/** Today's farm calendar date as YYYY-MM-DD. */
export function todayLocalIso(now = new Date()) {
  return farmDateFormat ? farmDateFormat.format(now) : asLocalIso(now).slice(0, 10);
}

// The farm's day as the backend decides it (the session's `farm_today`, BR-035). It is the day
// when the session was read; /me is read again when the app comes back to the front, so it
// doesn't outlive the farm's midnight. A list sends its own (`meta.farm_today`), which wins.
let backendFarmToday = null;

/** Called by the session with the backend's `farm_today` (YYYY-MM-DD); anything else is ignored. */
export function setFarmToday(value) {
  backendFarmToday = /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? '')) ? String(value) : null;
}

/**
 * The farm's current day (YYYY-MM-DD) from the session, for marking "Today"; null until the
 * backend has sent it (nothing is marked then: the device's clock never decides it).
 */
export function farmToday() {
  return backendFarmToday;
}

/**
 * A moment's clock time on the farm, "06:12" (24-hour), in the farm's timezone from the
 * backend (the device's until it is known); null when it can't be read.
 */
export function formatFarmTime(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    ...(farmTimeZone ? { timeZone: farmTimeZone } : {}),
  }).format(date);
}

/** The hour (0–23) on the farm's clock at `now` (the device's until the farm's zone is known). */
export function farmHour(now = new Date()) {
  const match = /^(\d{2}):/.exec(formatFarmTime(now) ?? '');
  return match ? Number(match[1]) : now.getHours();
}

/**
 * Now as YYYY-MM-DDTHH:mm in the device's time, the value an <input type="datetime-local">
 * expects (the browser reads that input in the device's time, not the farm's).
 */
export function nowLocalDateTimeInput(now = new Date()) {
  return asLocalIso(now).slice(0, 16);
}

/**
 * The local calendar date of a moment, as YYYY-MM-DD; null when it can't be read.
 * A date that is already YYYY-MM-DD (as the backend sends calendar dates) is
 * returned unchanged: parsing it would treat it as UTC midnight and could shift it.
 */
export function toLocalIsoDate(value) {
  // new Date(null) is the 1970 epoch, not "no date".
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : todayLocalIso(date);
}

/**
 * An <input type="datetime-local"> value (device time) as an ISO date-time with the
 * offset the backend needs; null when empty or unreadable.
 */
export function dateTimeInputToIso(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
