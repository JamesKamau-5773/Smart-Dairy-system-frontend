// Changes to a cached /production/yield/daily list (`{ items, farmToday, total }`, items as the
// API sent them). Each helper returns a function from items to items, for the one place that
// writes them to the cache (useVerifyMilkRecord's updateDailyLists). Nothing here works out a
// status or a total: the values put in come from the server, or are the change the farmer made.

/** The cached record (a session's entry, as the API sent it) with this id, or null. */
export function findDailyRecord(data, recordId) {
  for (const item of data?.items ?? []) {
    for (const entry of Object.values(item?.sessions ?? {})) {
      if (entry && entry.id === recordId) return entry;
    }
  }
  return null;
}

/**
 * Items with the record `recordId` replaced by `change(entry)`, and its cow-day then passed to
 * `changeDay` (unchanged by default); every other item unchanged.
 */
export const withRecord = (recordId, change, changeDay = (item) => item) => (items) => items.map((item) => {
  const sessions = item?.sessions ?? {};
  const name = Object.keys(sessions).find((key) => sessions[key]?.id === recordId);
  if (!name) return item;
  return changeDay({ ...item, sessions: { ...sessions, [name]: change(sessions[name]) } });
});

/**
 * Items after the server's verify answer (BR-047): the record `recordId` takes the answer's
 * record, and its cow-day takes the answer's `day_status` (the cow-day's status after the verify,
 * as /production/yield/daily sends it). Every other item unchanged.
 */
export const withVerifyAnswer = (recordId, { day_status: dayStatus, ...record }) => withRecord(
  recordId,
  (entry) => ({ ...entry, ...record }),
  (item) => (dayStatus ? { ...item, status: dayStatus } : item),
);
