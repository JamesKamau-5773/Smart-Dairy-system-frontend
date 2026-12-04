/** Maandishi ya ukurasa wa usajili (pages/settings/SubscriptionSettings.jsx). */
export const subscriptionCopy = {
  title: 'Usajili', // REVIEW
  subtitle: 'Mpango wa shamba lako, kama Maziwa Smart inavyouhifadhi. Kila mpango una huduma zote.', // REVIEW
  menuLink: 'Usajili', // REVIEW
  loading: 'Inapakia usajili…', // REVIEW
  nothingYet: 'Bado hakuna usajili wa kuonyesha kwa shamba hili.', // REVIEW
  statuses: {
    TRIAL: 'Majaribio bila malipo', // REVIEW
    ACTIVE: 'Unatumika', // REVIEW
    GRACE: 'Kipindi cha nyongeza', // REVIEW
    READ_ONLY: 'Kusoma tu', // REVIEW
    NOT_STARTED: 'Haujaanza', // REVIEW
    EXEMPT: 'Hakuna malipo', // REVIEW
  },
  tiers: { SMALL: 'Mdogo', MEDIUM: 'Unaokua', LARGE: 'Mkubwa' }, // REVIEW
  plan: {
    title: 'Mpango wako', // REVIEW
    status: 'Hali', // REVIEW
    tier: 'Mpango', // REVIEW
    animalsCounted: 'Wanyama waliohesabiwa', // REVIEW
    animalsCountedHint: 'Wanyama walio hai kwenye rejista, ndama wakiwemo. Mpango unafuata idadi hii.', // REVIEW
    periodEnds: 'Kipindi kinaisha', // REVIEW
    graceEnds: 'Nyongeza inaisha', // REVIEW
    readOnlySince: 'Kusoma tu tangu', // REVIEW
    monthly: 'Bei ya mwezi', // REVIEW
    yearly: 'Bei ya mwaka', // REVIEW
    credit: 'Salio', // REVIEW
    founding: 'Bei ya shamba mwanzilishi', // REVIEW
    foundingUntil: (date) => `Bei ya uzinduzi hadi ${date}`, // REVIEW
    foundingFromFirstPayment: 'Bei ya uzinduzi, inafungwa tangu malipo yako ya kwanza', // REVIEW
  },
  mpesa: {
    title: 'Lipa kwa M-Pesa', // REVIEW
    plan: 'Kipindi cha malipo', // REVIEW
    monthly: 'Kila mwezi', // REVIEW
    yearly: 'Kila mwaka', // REVIEW
    perMonth: (amount) => `${amount} kwa mwezi`, // REVIEW
    perYear: (amount) => `${amount} kwa mwaka`, // REVIEW
    phone: 'Nambari ya simu ya M-Pesa', // REVIEW
    phonePlaceholder: 'mf. 0712 345 678', // REVIEW
    phoneHint: 'Ombi la malipo litatumwa kwa nambari hii.', // REVIEW
    pay: (amount) => `Lipa ${amount}`, // REVIEW
    paying: 'Inatuma ombi…', // REVIEW
    needsConnection: 'Kulipa kunahitaji mtandao.', // REVIEW
  },
  pay: {
    title: 'Jinsi ya kulipa', // REVIEW
    instructionsPending: 'Maelezo ya malipo yataonyeshwa hapa.', // REVIEW
    reference: 'Namba ya shamba', // REVIEW
    referenceHint: 'Taja namba hii ya shamba unapolipa ili malipo yarekodiwe kwa shamba hili.', // REVIEW
    recordedByHand: 'Kwa sasa malipo yanarekodiwa kwa mkono. Ukurasa huu utabadilika malipo yako yakirekodiwa.', // REVIEW
  },
};
