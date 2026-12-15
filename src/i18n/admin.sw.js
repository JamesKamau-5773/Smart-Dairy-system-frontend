/** Kiswahili for admin.en.js; keys and function arguments match the English file. */
export const adminCopy = {
  platform: {
    title: 'Msimamizi wa mfumo', // REVIEW
    body: 'Thibitisha malipo ya M-Pesa yaliyotumwa na mashamba hapa chini. Zana za kusimamia vyama vya ushirika na mashamba zitakuwa programu tofauti.', // REVIEW
    signedInAs: (name) => `Umeingia kama ${name}, msimamizi wa mfumo.`, // REVIEW
  },

  paymentClaims: {
    title: 'Malipo ya M-Pesa ya kuthibitisha', // REVIEW
    intro: 'Kagua kila nambari kwenye taarifa yako ya M-Pesa. Ukithibitisha, shamba linaongezewa muda wa malipo.', // REVIEW
    filters: { PENDING: 'Ya kukagua', APPROVED: 'Yaliyothibitishwa', REJECTED: 'Yaliyokataliwa' }, // REVIEW
    loading: 'Inapakia malipo…', // REVIEW
    loadFailed: 'Hatukuweza kupakia malipo. Angalia mtandao kisha ujaribu tena.', // REVIEW
    empty: 'Hakuna kitu hapa.', // REVIEW
    plans: { MONTHLY: 'Mwezi 1', YEARLY: 'Miezi 12' }, // REVIEW
    code: 'Nambari ya M-Pesa', // REVIEW
    amount: 'Kiasi kilichotumwa', // REVIEW
    owed: 'Bei ya mpango', // REVIEW
    paidOn: 'Ilitumwa', // REVIEW
    plan: 'Mpango', // REVIEW
    approve: 'Thibitisha malipo', // REVIEW
    reject: 'Kataa', // REVIEW
    rejectReason: 'Kwa nini? Shamba litaona hili.', // REVIEW
    rejectSubmit: 'Kataa malipo', // REVIEW
    cancel: 'Ghairi', // REVIEW
    working: 'Inahifadhi…', // REVIEW
    rejectedBecause: (reason) => `Sababu: ${reason}`, // REVIEW
  },

  members: {
    inviteCreated: 'Mwaliko wa mwanachama umeundwa. Shiriki kiungo kilichotolewa na mfumo hapa chini.',
    inviteFailed: 'Imeshindwa kutuma mwaliko huu. Angalia taarifa kisha ujaribu tena.',
    needCsv: 'Ambatisha faili la CSV kabla ya kuingiza wanachama.',
    csvDone: (created) => `Wanachama ${created} wameongezwa kutoka CSV.`, // REVIEW
    csvPartly: (created, failed) => `Wanachama ${created} wameongezwa. Safu ${failed} hazikuongezwa:`, // REVIEW
    csvRow: (row, reason) => `Safu ${row}: ${reason}`, // REVIEW
    csvRowErrorsLabel: 'Safu ambazo hazikuongezwa', // REVIEW
    csvFailed: 'Imeshindwa kuingiza orodha ya wanachama. Angalia muundo wa faili kisha ujaribu tena.',
    manualBadge: 'Mwaliko mmoja',
    title: 'Alika mwanachama',
    subtitle: 'Alika mwanachama mmoja mmoja na umpe jukumu kulingana na sera ya shamba.',
    fullName: 'Jina kamili',
    email: 'Barua pepe (si lazima)', // REVIEW
    phone: 'Namba ya simu',
    role: 'Jukumu',
    linkTitle: 'Kiungo cha mwanachama',
    linkText: 'Kwa usalama, kiungo hiki hutolewa tu baada ya mfumo kukubali mwaliko.',
    sending: 'Inatuma mwaliko…',
    send: 'Tuma mwaliko',
    bulkBadge: 'Kuingiza wengi',
    csvTitle: 'Usajili kwa CSV',
    csvText: 'Ingiza wanachama wengi kwa mara moja. Tumia vichwa hivi: full_name,email,phone_number,role.',
    defaultRole: 'Jukumu la kawaida (si lazima)', // REVIEW
    noDefaultRole: 'Hakuna: kila safu inataja jukumu lake', // REVIEW
    defaultRoleHint: 'Hupewa safu zisizo na jukumu. Jukumu la safu lenyewe hushinda kila wakati.', // REVIEW
    csvFile: 'Faili la CSV',
    noFile: 'Hakuna faili lililochaguliwa',
    accepted: 'Muundo unaokubalika: .csv',
    chooseFile: 'Chagua faili',
    uploading: 'Inapakia CSV…',
    import: 'Ingiza wanachama wa CSV',
    statusTitle: 'Hali ya usajili',
  },

  claim: {
    missingToken: 'Tokeni ya mwaliko haipo. Tumia kiungo sahihi cha mwaliko.',
    badUsername: 'Chagua jina la mtumiaji lenye herufi 3 hadi 32: herufi, namba, nukta, mistari ya chini au vistari.',
    shortPassword: 'Nenosiri lazima liwe na angalau herufi 8.',
    mismatch: 'Nenosiri la uthibitisho halilingani.',
    failed: 'Imeshindwa kudai akaunti.',
    badge: 'Kudai kwa usalama',
    title: 'Dai akaunti yako', // REVIEW: "dai" for claiming an invited account
    subtitle: 'Chagua jina la mtumiaji na uweke nenosiri ili kuwasha akaunti uliyoalikwa.',
    statusTitle: 'Hali ya kudai',
    activatedTitle: 'Akaunti imewashwa',
    activatedText: 'Jina lako la mtumiaji liko hapa chini. Unaweza pia kuingia kwa namba yako ya simu iliyosajiliwa.',
    username: 'Jina la mtumiaji',
    registeredPhone: (phone) => `Simu iliyosajiliwa: ${phone}`,
    continue: 'Endelea kwenye shamba lako',
    inviteToken: 'Tokeni ya mwaliko',
    chooseUsername: 'Chagua jina la mtumiaji',
    usernameRule: 'Tumia herufi 3 hadi 32: herufi, namba, nukta, mistari ya chini au vistari.',
    usernameHint: 'Tumia jina hili na nenosiri lako jipya utakapoingia tena. Namba yako ya simu iliyosajiliwa pia inafanya kazi.',
    newPassword: 'Nenosiri jipya',
    confirmPassword: 'Thibitisha nenosiri',
    showPassword: 'Onyesha nenosiri',
    hidePassword: 'Ficha nenosiri',
    showConfirm: 'Onyesha nenosiri la uthibitisho',
    hideConfirm: 'Ficha nenosiri la uthibitisho',
    claiming: 'Inadai akaunti…',
    submit: 'Dai akaunti',
  },

  requiredReset: {
    tooShort: 'Nenosiri lako jipya lazima liwe na angalau herufi 12.',
    mismatch: 'Manenosiri hayalingani.',
    title: 'Weka nenosiri lako binafsi',
    subtitle: 'Badilisha nenosiri la muda kabla ya kuingia kwenye shamba lako.',
    errorTitle: 'Nenosiri halijabadilishwa',
    newPassword: 'Nenosiri jipya',
    showPasswords: 'Onyesha manenosiri',
    hidePasswords: 'Ficha manenosiri',
    hint: 'Tumia angalau herufi 12.',
    confirmPassword: 'Thibitisha nenosiri',
    saving: 'Inabadilisha nenosiri…',
    submit: 'Hifadhi nenosiri na uendelee',
  },
};
