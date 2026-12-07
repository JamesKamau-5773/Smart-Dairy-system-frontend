/**
 * Kiswahili for the shared building blocks. Same keys as common.en.js; anything missing falls
 * back to English. Pages pass in their own nouns, so list sentences put the noun after a colon
 * or at the end, where it needs no agreement. Lines marked REVIEW need a native speaker's check.
 */
const changes = (count) => (count === 1 ? 'Badiliko 1' : `Mabadiliko ${count}`);

export const commonCopy = {
  confirm: {
    title: 'Thibitisha',
    message: 'Una uhakika unataka kuendelea?',
    confirm: 'Thibitisha',
    cancel: 'Ghairi',
    pleaseWait: 'Subiri kidogo…',
    typeBefore: 'Andika',
    typeAfter: 'ili kuthibitisha',
  },

  modal: {
    close: 'Funga',
  },

  controls: {
    moreActions: 'Vitendo zaidi', // REVIEW
    close: 'Funga',
    back: 'Rudi',
    showPassword: 'Onyesha nenosiri',
    hidePassword: 'Ficha nenosiri',
    increase: 'Ongeza',
    decrease: 'Punguza',
    showDetails: 'Onyesha maelezo',
    hideDetails: 'Ficha maelezo',
    dismiss: 'Funga ujumbe', // REVIEW
    pickDate: (label) => `Chagua ${label.toLowerCase()} kwenye kalenda`, // REVIEW
    dismissMilestone: 'Funga ujumbe wa hatua', // REVIEW
    hideChecklist: 'Ficha orodha ya kuanza', // REVIEW
    about: (label) => `Kuhusu ${label}`,
    explainCostTypes: 'Eleza aina za gharama', // REVIEW
    toggleSuggestions: 'Onyesha au ficha mapendekezo', // REVIEW
    showConfirmPassword: 'Onyesha nenosiri la uthibitisho', // REVIEW
    hideConfirmPassword: 'Ficha nenosiri la uthibitisho', // REVIEW
    showPasswords: 'Onyesha manenosiri', // REVIEW
    hidePasswords: 'Ficha manenosiri', // REVIEW
    actionsFor: (name) => `Vitendo vya ${name}`, // REVIEW
    previousMonth: 'Nenda mwezi uliopita', // REVIEW
    nextMonth: 'Nenda mwezi ujao', // REVIEW
    syncStatus: (online, pending) => `${online ? 'Mtandaoni' : 'Nje ya mtandao'}, mabadiliko ${pending} yanasubiri`, // REVIEW
  },

  draft: {
    restored: 'Tumerudisha ulichokuwa ukiandika kabla programu haijafungwa.',
    startOver: 'Anza upya',
    ok: 'Sawa',
  },

  session: {
    title: 'Tafadhali ingia tena',
    message: 'Kwa usalama wako umetolewa. Ulichoandika kwenye ukurasa huu kimehifadhiwa. Ingia, kisha bonyeza Hifadhi tena.',
    identifier: 'Jina la mtumiaji au namba ya simu',
    password: 'Nenosiri',
    missing: 'Weka jina la mtumiaji au namba ya simu, na nenosiri lako.',
    pending: (count) => `${changes(count)} ${count === 1 ? 'linasubiri' : 'yanasubiri'} kutumwa. Ingia ili ${count === 1 ? 'litumwe' : 'yatumwe'}; ukitoka, ${count === 1 ? 'litabaki' : 'yatabaki'} kwenye simu hii hadi utakapoingia tena hapa.`, // REVIEW
    signingIn: 'Inaingia…',
    signIn: 'Ingia uendelee',
    signOut: 'Toka badala yake',
  },

  person: {
    teamMember: 'Mwanatimu', // REVIEW
    notRecorded: 'Haijarekodiwa', // REVIEW
  },

  farmUnavailable: {
    title: 'Shamba hili halipatikani tena kwako', // REVIEW
    message: 'Akaunti yako sasa inafungua shamba jingine. Endelea ili ulione.', // REVIEW
    continue: 'Endelea', // REVIEW
    failed: 'Imeshindikana kufikia seva. Angalia mtandao wako kisha ujaribu tena.', // REVIEW
  },

  queue: {
    title: 'Mabadiliko yaliyohifadhiwa kwenye simu hii',
    intro: 'Mabadiliko yaliyohifadhiwa kwenye simu hii hutumwa yenyewe mtandao ukirudi.',
    empty: 'Kila kitu kimetumwa.',
    kinds: {
      milk: 'Rekodi ya maziwa',
      inventory: 'Badiliko la stoo', // REVIEW
      customer: 'Rekodi ya mnunuzi',
      staff: 'Rekodi ya mfanyakazi',
      finance: 'Rekodi ya fedha',
      other: 'Badiliko lililohifadhiwa',
    },
    held: {
      SIGN_IN: { badge: 'Ingia ili kuhifadhi', detail: 'Bado haijatumwa: ingia tena na itatumwa.' }, // REVIEW
      SUBSCRIPTION_NOT_STARTED: { badge: 'Inasubiri mmiliki wa shamba athibitishe simu yake.', badgeCanAct: 'Thibitisha simu yako ili ihifadhiwe.', detail: 'Bado haijatumwa: itatumwa namba ya simu ya mmiliki wa shamba ikithibitishwa.' }, // REVIEW
      SUBSCRIPTION_READ_ONLY: { badge: 'Inasubiri shamba lihuishiwe usajili', badgeCanAct: 'Huisha usajili ili kuhifadhi', detail: 'Bado haijatumwa: itatumwa usajili wa shamba ukihuishwa.' }, // REVIEW
    },
    rejected: (detail) => `Badiliko hili halikukubaliwa. ${detail} Rekebisha taarifa kwenye ukurasa husika, kisha ondoa nakala hii ikiwa huihitaji tena.`,
    removeQuestion: 'Ondoa badiliko hili ambalo halijatumwa?',
    keep: 'Acha',
    remove: 'Ondoa',
    removeLabel: (kind) => `Ondoa: ${kind}`,
    removeHint: 'Ondoa badiliko ambalo halijatumwa',
    close: 'Funga',
    sending: 'Inatuma…',
    sendNow: 'Tuma sasa',
  },

  list: {
    tryAgain: 'Jaribu tena',
    offlineTitle: (label) => `Huna mtandao, na bado hakuna kilichohifadhiwa kwenye simu hii: ${label}.`, // REVIEW
    offlineDetail: 'Zitapakia zenyewe mtandao ukirudi.',
    errorTitle: (label) => `Imeshindwa kupakia: ${label}.`,
    errorDetail: 'Angalia mtandao wako ujaribu tena.',
    stale: (label) => `Inaonyesha zilizohifadhiwa kwenye simu hii: ${label}. Imeshindwa kusasisha:`,
    staleDetail: 'angalia mtandao wako.',
    statUnavailable: (label) => `Haipatikani hadi zipakie: ${label}`,
    slow: (label) => `Bado inapakia: ${label}. Mtandao wako unaonekana kuwa wa polepole. Zitaonekana mara zitakapofika.`,
  },

  filters: {
    resetFilters: 'Futa vichujio',
    active: (count) => (count === 1 ? 'Kichujio 1 kimewekwa' : `Vichujio ${count} vimewekwa`), // REVIEW
    all: 'Zote',
    searchShort: 'Tafuta',
  },

  summary: {
    offline: 'Huna mtandao na jumla hizi bado hazijahifadhiwa kwenye simu hii. Zitapakia mtandao ukirudi.',
    loadFailed: 'Imeshindwa kupakia jumla.',
    refreshFailed: 'Imeshindwa kusasisha.',
    checkConnection: 'Angalia mtandao wako.',
    updated: (ago) => `Imesasishwa ${ago.toLowerCase()}`, // REVIEW
    scope: (label) => `Jumla za ${label}`,
    caption: (label) => `Muhtasari · ${label}`, // REVIEW
    acrossYears: 'Jumla huonyeshwa kwa mwaka mmoja kwa wakati. Chagua tarehe ndani ya mwaka mmoja ili kuziona.', // REVIEW
    fullReport: 'Ona ripoti kamili',
    dates: 'Tarehe',
  },

  groups: {
    totalsUnavailable: 'jumla hazipatikani',
    countUnavailable: 'idadi haipatikani',
    totalsFailed: 'Jumla za makundi zimeshindwa kupakia, kwa hivyo vichwa vinaonyesha —.',
    ungrouped: 'Kundi la tarehe halipatikani',
    today: 'Leo',
    emptyDay: 'Hakuna rekodi zilizopakiwa kwa siku hii.',
  },

  time: {
    unknown: 'Haijulikani',
    justNow: 'Sasa hivi',
    minutesAgo: (count) => `dakika ${count} zilizopita`,
    hoursAgo: (count) => `saa ${count} zilizopita`,
    daysAgo: (count) => (count === 1 ? 'jana' : `siku ${count} zilizopita`),
  },

  photo: {
    dataSaverHint: 'Okoa data imewashwa. Gusa ili kupakia picha hii.',
    show: 'Onyesha picha',
    view: 'Tazama picha', // REVIEW
  },

  ui: {
    dismiss: 'Funga',
    close: 'Funga',
    moreActions: 'Vitendo zaidi',
    didYouMean: 'Ulimaanisha',
    syncStatus: 'Fungua hali ya kutuma',
  },
  dateRange: {
    label: 'Chagua tarehe',
    from: 'Kuanzia',
    to: 'Hadi',
    reversed: 'Tarehe ya Kuanzia lazima iwe sawa au kabla ya tarehe ya Hadi.',
    cancel: 'Ghairi',
    apply: 'Tumia',
    rangeLabel: 'Kipindi cha tarehe', // REVIEW
    dayLabel: 'Chagua siku', // REVIEW
    day: 'Siku',
    anyDay: 'Siku yoyote', // REVIEW
    clear: 'Futa', // REVIEW
  },
  // TODO(i18n-sw): English placeholders, need a Kiswahili translation.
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
  // TODO(i18n-sw): English placeholders, need a Kiswahili translation.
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
