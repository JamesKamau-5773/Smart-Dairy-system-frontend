import { dailyRowKey } from './milkRecords';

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

/** Items with the record `recordId` replaced by `change(entry)`; every other item unchanged. */
export const withRecord = (recordId, change) => (items) => items.map((item) => {
  const sessions = item?.sessions ?? {};
  const name = Object.keys(sessions).find((key) => sessions[key]?.id === recordId);
  if (!name) return item;
  return { ...item, sessions: { ...sessions, [name]: change(sessions[name]) } };
});

/** Items with each cow-day the server sent again (`rows`) replaced by the server's; none added. */
export const withDayRows = (rows) => {
  const byKey = new Map((rows ?? []).map((row) => [dailyRowKey(row), row]));
  return (items) => items.map((item) => byKey.get(dailyRowKey(item)) ?? item);
};
