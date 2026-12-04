/**
 * Kiswahili for the Production Log. Same keys as production.en.js; anything missing falls back
 * to English. Lines marked REVIEW need checking by a native speaker before release.
 */
export const productionCopy = {
  title: 'Rekodi za Maziwa',
  heading: { lead: 'Rekodi', rest: 'ya Maziwa ya Kila Siku' }, // REVIEW
  description: 'Kagua rekodi za maziwa, ona ng’ombe walio kwenye dawa, na fanya kazi mahali pamoja kwa vichujio na historia ya mabadiliko.', // REVIEW
  recordMilk: 'Rekodi Maziwa',
  feedCalf: 'Lisha Ndama',
  rowsLabel: 'rekodi za maziwa',
  sectionLabel: 'Rekodi za maziwa',
  searchLabel: 'Tafuta kwa jina la ng’ombe au namba ya hereni',
  searchPlaceholder: 'Tafuta jina au namba ya hereni',
  date: 'Tarehe',
  session: 'Kipindi',

  columns: {
    lead: '',
    session: 'Kipindi',
    cow: 'Ng’ombe',
    milker: 'Mkamuaji',
    total: 'Jumla (L)',
    status: 'Hali',
    vsAvg: 'Dhidi ya siku 7', // REVIEW: alternative "Tofauti (siku 7)"
    actions: 'Vitendo',
  },
  recordedVia: { app: 'Programu', whatsapp: 'WhatsApp', import: 'Iliyoingizwa', system: 'Mfumo' }, // REVIEW
  showing: (shown, total) => (total == null
    ? `Safu ${shown} (moja kwa kila ng’ombe kwa siku)`
    : `Inaonyesha safu ${shown} kati ya ${total} (moja kwa kila ng’ombe kwa siku)`), // REVIEW
  sessions: { morning: 'Asubuhi', afternoon: 'Mchana', evening: 'Jioni', unknown: 'Haijulikani' },
  allSessions: 'Vipindi vyote', // REVIEW
  filtersTitle: 'Tafuta na uchuje rekodi za maziwa', // REVIEW
  statuses: { Verified: 'Imethibitishwa', Pending: 'Inasubiri', Flagged: 'Imealamishwa', Isolated: 'Yametengwa' }, // REVIEW: "Flagged", "Isolated" (milk kept apart)

  delete: 'Futa',
  actionsFor: (cow) => `Vitendo vya maziwa ya ${cow}`, // REVIEW
  verifySession: (session) => `Thibitisha ${session}`, // REVIEW
  editSession: (session) => `Hariri ${session}`, // REVIEW
  deleteSession: (session) => `Futa ${session}`, // REVIEW
  sessionMilkedBy: (session) => `${session}: amekamua`, // REVIEW
  sessionRecordedBy: (session) => `${session}: ameandika`, // REVIEW
  sessionVerifiedAt: (session) => `${session}: imethibitishwa`, // REVIEW
  sessionVerifiedBy: (session) => `${session}: imethibitishwa na`, // REVIEW
  duplicates: (count) => `Rekodi ${count} kwenye kipindi hiki: ya mwisho inaonyeshwa, jumla inazihesabu zote`, // REVIEW
  detailsFor: (cow) => `Maelezo zaidi ya ${cow}`, // REVIEW

  emptyFirst: 'Bado hakuna maziwa yaliyorekodiwa. Ukamuaji utakaorekodiwa utaonekana hapa.',
  recordFirst: 'Rekodi ukamuaji wa kwanza',
  emptyFiltered: 'Hakuna rekodi za maziwa zinazolingana na vichujio ulivyochagua.',
  clearFilters: 'Ondoa vichujio', // REVIEW

  deleteTitle: 'Futa rekodi ya maziwa',
  deleteMessage: (cow) => `Futa rekodi ya maziwa ya ${cow}? Hili haliwezi kurudishwa.`,
  deleted: 'Rekodi ya maziwa imefutwa.',
  deleteFailed: 'Imeshindwa kufuta rekodi hii ya maziwa. Jaribu tena.',
  verifyFailed: 'Imeshindwa kuthibitisha rekodi hii ya maziwa. Jaribu tena.',

  medicineTitle: 'Ng’ombe walio kwenye dawa: usichanganye maziwa yao',
  medicineMessage: (count) => `Ng’ombe ${count} ${count === 1 ? 'yuko' : 'wako'} katika kipindi cha kusubiri dawa kuisha. Rekodi za maziwa yao zimezuiliwa ili maziwa mengine yasichafuliwe.`, // REVIEW: "withdrawal period"

  tiles: {
    label: 'Jumla za maziwa',
    totalVolume: 'Jumla ya Maziwa',
    verified: 'Zilizothibitishwa',
    pending: 'Zinazosubiri',
    flagged: 'Zilizoalamishwa', // REVIEW
  },

  group: {
    noun: ['rekodi', 'rekodi'],
    entries: (_count, formatted) => `rekodi ${formatted}`,
    // Same number for one or many in Kiswahili; the count is kept so the signature matches English.
    // eslint-disable-next-line no-unused-vars
    entriesWord: (_count) => 'rekodi',
    describe: (litres) => litres,
  },

  queued: {
    title: (count) => `Bado hazijatumwa (${count})`,
    savedHere: 'Zimehifadhiwa kwenye simu hii.',
    whenOnline: 'Zitatumwa zenyewe ukirudi mtandaoni.',
    sending: 'Inatuma sasa…',
    soon: 'Zitatumwa zenyewe baada ya muda mfupi.',
    cow: 'Ng’ombe',
    needsAttention: 'Inahitaji uangalizi',
    notSent: 'Bado haijatumwa',
  },

  // Orodha ya rekodi kwenye simu.
  phone: {
    atAvg: 'wastani', // REVIEW
    drop: 'kushuka', // REVIEW
    higher: 'juu',
    lower: 'chini',
    rowLabel: ({ cow, litres, sessions, status }) => [cow, `lita ${litres}`, sessions, status].filter(Boolean).join(', '),
    sheetSessionTitle: (session, time) => [session, time].filter(Boolean).join(' · '),
    dayTotal: 'Jumla ya siku', // REVIEW
    litres: 'Lita',
    sheetLabel: 'Maelezo ya rekodi ya maziwa', // REVIEW
    close: 'Funga',
    vsAvg: (avg) => `dhidi ya wastani wa siku 7: ${avg}`, // REVIEW
    status: 'Hali',
    milkedBy: 'Amekamua', // REVIEW
    recordedBy: 'Ameandika', // REVIEW
    sameAsMilker: 'Aliyekamua', // REVIEW
    recordedAt: 'Iliandikwa', // REVIEW
    verifiedAt: 'Imethibitishwa', // REVIEW
    verifiedBy: 'Imethibitishwa na', // REVIEW
    history: 'Historia ya maziwa',
  },

  calves: {
    title: 'Maziwa ya ndama ya karibuni', // REVIEW
    totals: (_count, formattedCount, litres) => `Ulishaji ${formattedCount} · ${litres} yametolewa`, // REVIEW
    viewAll: 'Ona zote',
    loading: 'Inapakia ulishaji wa ndama…',
    failed: 'Imeshindwa kupakia ulishaji wa ndama.',
    empty: 'Hakuna ulishaji wa ndama uliorekodiwa.',
    date: 'Tarehe',
    calf: 'Ndama',
    litres: 'Maziwa Yaliyotumika', // REVIEW
    notes: 'Maelezo',
  },
};
