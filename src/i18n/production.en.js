/**
 * Text for the Production Log page, its period totals and grouped list, the "not sent yet"
 * milk list and the recent calf feedings card. The milk form itself is in milk.en.js.
 */
export const productionCopy = {
  title: 'Production Log',
  heading: { lead: 'Daily', rest: 'Milk Log' },
  description: 'Review milk entries, keep withdrawals visible, and work from a single place with filters and edit history.',
  recordMilk: 'Record Milk',
  feedCalf: 'Feed Calf',
  rowsLabel: 'milk records',
  sectionLabel: 'Milk entries',
  searchLabel: 'Search by cow name or ear tag',
  searchPlaceholder: 'Search cow name or ear tag',
  date: 'Date',
  session: 'Session',

  columns: {
    lead: '',
    session: 'Session',
    cow: 'Cow',
    milker: 'Milker',
    total: 'Total (L)',
    status: 'Status',
    vsAvg: 'vs 7-day Avg',
    actions: 'Actions',
  },
  // Who entered a record when there is no user (BR-019): the backend's `recorded_via`.
  recordedVia: { app: 'App', whatsapp: 'WhatsApp', import: 'Import', system: 'System' },
  // Rows are one per cow per farm day (BR-034).
  showing: (shown, total) => (total == null
    ? `${shown} ${shown === 1 ? 'row' : 'rows'} (one per cow per day)`
    : shown === total ? `Showing all ${total} ${total === 1 ? 'row' : 'rows'} (one per cow per day)` : `Showing ${shown} of ${total} rows (one per cow per day)`),
  sessions: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', unknown: 'Unknown' },
  allSessions: 'All sessions',
  filtersTitle: 'Search and filter milk records',
  statuses: { Verified: 'Verified', Pending: 'Pending', Flagged: 'Flagged', Isolated: 'Kept apart' },

  delete: 'Delete',
  actionsFor: (cow) => `Milk actions for ${cow}`,
  // A recorded session's actions in the row's ⋮ menu (BR-034): the session is in the label.
  verifySession: (session) => `Verify ${session}`,
  editSession: (session) => `Edit ${session}`,
  deleteSession: (session) => `Delete ${session}`,
  sessionMilkedBy: (session) => `${session}: milked by`,
  sessionRecordedBy: (session) => `${session}: recorded by`,
  sessionVerifiedAt: (session) => `${session}: verified`,
  sessionVerifiedBy: (session) => `${session}: verified by`,
  // A session holding duplicates saved before they were refused: the latest is shown.
  duplicates: (count) => `${count} records in this session: the latest is shown, the total counts all of them`,
  // The button that opens a row's folded columns (Milker, vs 7-day…) on narrower screens.
  detailsFor: (cow) => `More details for ${cow}`,

  emptyFirst: 'No milk recorded yet. Logged milkings will appear here.',
  recordFirst: 'Record the first milking',
  emptyFiltered: 'No milk log entries match the selected filters.',
  clearFilters: 'Clear filters',

  deleteTitle: 'Delete milk record',
  deleteMessage: (cow) => `Delete milk record for ${cow}? This can’t be undone.`,
  deleted: 'Milk record deleted.',
  deleteFailed: 'Couldn’t delete this milk record. Try again.',
  verifyFailed: 'Couldn’t verify this milk record. Try again.',

  medicineTitle: 'Cows on medicine: do not mix their milk',
  medicineMessage: (count) => `${count} ${count === 1 ? 'cow is' : 'cows are'} in a withdrawal period. Their milk entries are restricted so the batch isn’t contaminated.`,

  tiles: {
    label: 'Milk totals',
    totalVolume: 'Total Volume',
    verified: 'Verified Entries',
    pending: 'Pending Entries',
    flagged: 'Flagged Entries',
  },

  group: {
    noun: ['entry', 'entries'],
    entries: (count, formatted) => `${formatted} ${count === 1 ? 'entry' : 'entries'}`,
    entriesWord: (count) => (count === 1 ? 'entry' : 'entries'),
    describe: (litres) => litres,
  },

  queued: {
    title: (count) => `Not sent yet (${count})`,
    savedHere: 'Saved on this phone.',
    whenOnline: 'They will be sent automatically when you’re back online.',
    sending: 'Sending now…',
    soon: 'They will be sent automatically in a moment.',
    cow: 'Cow',
    needsAttention: 'Needs attention',
    notSent: 'Not sent yet',
  },

  // The records list on phones (the desktop table keeps the keys above).
  phone: {
    atAvg: 'at avg',
    drop: 'drop',
    higher: 'up',
    lower: 'down',
    rowLabel: ({ cow, litres, sessions, status }) => [cow, `${litres} litres`, sessions, status].filter(Boolean).join(', '),
    sheetSessionTitle: (session, time) => [session, time].filter(Boolean).join(' · '),
    dayTotal: 'Day total',
    litres: 'Litres',
    sheetLabel: 'Milk record details',
    close: 'Close',
    vsAvg: (avg) => `vs 7-day avg ${avg}`,
    status: 'Status',
    milkedBy: 'Milked by',
    recordedBy: 'Recorded by',
    sameAsMilker: 'Same as milker',
    recordedAt: 'Recorded at',
    verifiedAt: 'Verified',
    verifiedBy: 'Verified by',
    history: 'Milk history',
  },

  calves: {
    title: 'Recent calf milk allocations',
    // "53 feedings · 310.00 L allocated"; each part is the backend's or "—".
    totals: (count, formattedCount, litres) => `${formattedCount} ${count === 1 ? 'feeding' : 'feedings'} · ${litres} allocated`,
    viewAll: 'View all',
    loading: 'Loading calf feedings…',
    failed: 'Couldn’t load calf feedings.',
    empty: 'No calf feedings recorded.',
    date: 'Date',
    calf: 'Calf',
    litres: 'Milk Consumed',
    notes: 'Notes',
  },
};
