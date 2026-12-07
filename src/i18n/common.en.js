/**
 * Text for shared building blocks used on many pages: confirmation dialogs, list load states,
 * filters, period totals and grouped lists, the session-expired sheet, restored drafts, the
 * offline queue. A page passes its own nouns in (e.g. "milk records"),
 * so these sentences are written to read well around any noun.
 */
export const commonCopy = {
  confirm: {
    title: 'Confirm action',
    message: 'Are you sure you want to go ahead?',
    confirm: 'Confirm',
    cancel: 'Cancel',
    pleaseWait: 'Please wait…',
    // "Type KE-012 to confirm": the text to type sits between these two.
    typeBefore: 'Type',
    typeAfter: 'to confirm',
  },

  modal: {
    close: 'Close',
  },

  // Names for buttons that show only an icon (screen readers read these).
  controls: {
    moreActions: 'More actions',
    close: 'Close',
    back: 'Back',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    increase: 'Increase',
    decrease: 'Decrease',
    showDetails: 'Show details',
    hideDetails: 'Hide details',
    dismiss: 'Dismiss',
    pickDate: (label) => `Pick ${label.toLowerCase()} from a calendar`,
    dismissMilestone: 'Dismiss milestone',
    hideChecklist: 'Hide the setup checklist',
    about: (label) => `About ${label}`,
    explainCostTypes: 'Explain cost classifications',
    toggleSuggestions: 'Show or hide suggestions',
    showConfirmPassword: 'Show confirmation password',
    hideConfirmPassword: 'Hide confirmation password',
    showPasswords: 'Show passwords',
    hidePasswords: 'Hide passwords',
    actionsFor: (name) => `Actions for ${name}`,
    previousMonth: 'Go to the previous month',
    nextMonth: 'Go to the next month',
    syncStatus: (online, pending) => `${online ? 'Online' : 'Offline'}, ${pending} pending changes`,
  },

  draft: {
    restored: 'Restored what you were typing before the app closed.',
    startOver: 'Start over',
    ok: 'OK',
  },

  session: {
    title: 'Please sign in again',
    message: 'For your security you’ve been signed out. What you typed on this page is kept. Sign in, then press Save again.',
    identifier: 'Username or phone number',
    password: 'Password',
    missing: 'Enter your username or phone number and your password.',
    pending: (count) => `${count === 1 ? '1 change is' : `${count} changes are`} waiting to be sent. Sign in to keep sending them; if you sign out, they stay on this phone until you sign in here again.`,
    signingIn: 'Signing in…',
    signIn: 'Sign in and continue',
    signOut: 'Sign out instead',
  },

  // The X-Tenant-ID the page sent no longer matches the account (403, then /me says another
  // workspace): the farm the page was showing is gone for this person.
  // A person shown to others with no name the backend can show (BR-033, lib/personName.js).
  person: {
    teamMember: 'Team member',
    notRecorded: 'Not recorded',
  },

  farmUnavailable: {
    title: 'This farm is no longer available to you',
    message: 'Your account now opens a different farm. Continue to see it.',
    continue: 'Continue',
    failed: 'Couldn’t reach the server. Check your connection and try again.',
  },

  queue: {
    title: 'Changes saved on this phone',
    intro: 'Changes saved on this phone are sent automatically when your connection returns.',
    empty: 'Everything has been sent.',
    kinds: {
      milk: 'Milk record',
      inventory: 'Stock change',
      customer: 'Buyer record',
      staff: 'Staff record',
      finance: 'Money record',
      other: 'Saved change',
    },
    // A change held on this phone, by why it waits (HOLD_REASON): a short badge and a sentence.
    held: {
      SIGN_IN: { badge: 'Sign in to save', detail: 'Not sent yet: sign in again and it is sent.' },
      // `badgeCanAct` for the user who can release the hold (lib/subscription.js forHoldReleaser:
      // the owner for NOT_STARTED, subscription.pay for READ_ONLY), `badge` for everyone else.
      SUBSCRIPTION_NOT_STARTED: { badge: 'Waiting for the farm owner to verify their phone.', badgeCanAct: 'Verify your phone to save it.', detail: 'Not sent yet: it is sent once the farm owner’s phone number is verified.' },
      SUBSCRIPTION_READ_ONLY: { badge: 'Waiting for the farm to be renewed', badgeCanAct: 'Renew to save', detail: 'Not sent yet: it is sent once the farm’s subscription is renewed.' },
    },
    rejected: (detail) => `This change wasn’t accepted. ${detail} Correct the details on the right page, then remove this saved copy if you no longer need it.`,
    removeQuestion: 'Remove this unsent change?',
    keep: 'Keep',
    remove: 'Remove',
    removeLabel: (kind) => `Remove ${kind}`,
    removeHint: 'Remove unsent change',
    close: 'Close',
    sending: 'Sending…',
    sendNow: 'Send now',
  },

  list: {
    tryAgain: 'Try again',
    offlineTitle: (label) => `You’re offline, and ${label} haven’t been saved on this phone yet.`,
    offlineDetail: 'They will load automatically when your connection returns.',
    errorTitle: (label) => `Couldn’t load ${label}.`,
    errorDetail: 'Check your connection and try again.',
    stale: (label) => `Showing ${label} saved on this phone. Couldn’t refresh:`,
    staleDetail: 'check your connection.',
    statUnavailable: (label) => `Not available until ${label} load`,
    slow: (label) => `Still loading ${label} – your connection seems slow. They’ll appear as soon as they arrive.`,
  },

  filters: {
    resetFilters: 'Reset filters',
    active: (count) => `${count} ${count === 1 ? 'filter' : 'filters'} active`,
    all: 'All',
    // A search box's placeholder on a phone, where the page's longer one is cut off.
    searchShort: 'Search',
  },

  summary: {
    offline: 'You’re offline and these totals haven’t been saved on this phone yet. They will load when your connection returns.',
    loadFailed: 'Couldn’t load totals.',
    refreshFailed: 'Couldn’t refresh.',
    checkConnection: 'Check your connection.',
    updated: (ago) => `Updated ${ago.toLowerCase()}`,
    scope: (label) => `Totals for ${label}`,
    // The phone layout's caption over the figures: "Summary · 2026".
    caption: (label) => `Summary · ${label}`,
    acrossYears: 'Totals cover one calendar year at a time. Choose dates within one year to see them.',
    fullReport: 'View full report',
    dates: 'Dates',
  },

  groups: {
    totalsUnavailable: 'totals not available',
    countUnavailable: 'count not available',
    totalsFailed: 'Group totals couldn’t load, so headers show —.',
    ungrouped: 'Date group not available',
    today: 'Today',
    emptyDay: 'No records loaded for this day.',
  },

  // "Updated 3 hours ago" and similar (lib/audit.js).
  time: {
    unknown: 'Unknown',
    justNow: 'Just now',
    minutesAgo: (count) => `${count} minute${count > 1 ? 's' : ''} ago`,
    hoursAgo: (count) => `${count} hour${count > 1 ? 's' : ''} ago`,
    daysAgo: (count) => `${count} day${count > 1 ? 's' : ''} ago`,
  },

  photo: {
    dataSaverHint: 'Data saver is on. Tap to load this photo.',
    show: 'Show photo',
    view: 'View photo',
  },

  // Small shared controls.
  ui: {
    dismiss: 'Dismiss',
    close: 'Close',
    moreActions: 'More actions',
    didYouMean: 'Did you mean',
    syncStatus: 'Open synchronization status',
  },
  dateRange: {
    label: 'Custom date range',
    from: 'From',
    to: 'To',
    reversed: 'The From date must be on or before the To date.',
    cancel: 'Cancel',
    apply: 'Apply',
    rangeLabel: 'Date range',
    // The one-day filter (ToolbarDate).
    dayLabel: 'Choose a day',
    day: 'Day',
    anyDay: 'Any day',
    clear: 'Clear',
  },
  // The shared Download control for report files (ReportExportMenu).
  reportExport: {
    download: 'Download',
    preparing: 'Preparing…',
    menuLabel: 'Download format',
    formats: { pdf: 'PDF', xlsx: 'Excel', docx: 'Word', csv: 'CSV' },
    sharePdf: 'Share PDF',
    failed: 'Could not download the file.',
    shareFailed: 'Could not share the file.',
    shareTapAgain: 'The PDF is ready. Tap Share PDF again to send it.',
  },
  // The notifications panel (header bell). Each message comes from the backend in the user's
  // language and is shown as sent.
  notifications: {
    open: (count) => (count ? `Notifications, ${count} unread` : 'Notifications'),
    title: 'Notifications',
    markAllRead: 'Mark all as read',
    loadMore: 'Load more',
    loadingMore: 'Loading…',
    empty: 'No notifications yet.',
    unread: 'Unread',
    relatedDate: (date) => `For ${date}`,
    offline: 'You are offline. Notifications can be marked as read when you are back online.',
    listLabel: 'notifications',
    markFailed: 'Could not mark as read. Try again.',
  },
};
