import { SIGN_UP } from './signUp';
/**
 * Kiswahili for failed requests (keys as errors.en.js; anything missing falls back to English).
 * Lines marked REVIEW need checking by a native speaker before release.
 */
// Muda wa kusubiri (429 Retry-After), kwa sekunde au dakika, kamwe si saa ya ukutani.
const tryAgainIn = (seconds) => (seconds < 60
  ? `Jaribu tena baada ya sekunde ${seconds}`
  : `Jaribu tena baada ya dakika ${Math.ceil(seconds / 60)}`); // REVIEW

// The phone M-Pesa can't prompt: said for the code and for its `fields.phone` reason (Phase 4, P3).
const NOT_MPESA = 'M-Pesa haiwezi kutuma ombi la malipo kwa nambari hii. Tumia nambari ya M-Pesa ya Safaricom.'; // REVIEW

export const errorsCopy = {
  network: 'Hatukuweza kufikia seva. Angalia mtandao wako ujaribu tena.',
  generic: 'Kuna tatizo. Tafadhali jaribu tena.',
  fallback: 'Haikuweza kukamilika. Tafadhali jaribu tena baadaye kidogo.',
  server: 'Huduma haipatikani kwa muda. Tafadhali jaribu tena baadaye kidogo.',

  tryAgainIn,
  rateLimitedFor: (seconds) => `Majaribio mengi sana. ${tryAgainIn(seconds)}.`, // REVIEW

  codes: {
    // General
    VALIDATION_ERROR: 'Baadhi ya taarifa hazipo au zinahitaji kurekebishwa. Angalia sehemu za fomu ujaribu tena.',
    UNAUTHENTICATED: 'Huenda muda wako wa kuingia umeisha. Ingia tena, kisha ujaribu tena.',
    FORBIDDEN: 'Huna ruhusa ya kufanya hivyo. Hakikisha uko kwenye shamba sahihi au mwulize msimamizi wa shamba.',
    NOT_FOUND: 'Huenda kitu hiki hakipo tena. Onyesha upya ukurasa ujaribu tena.', // REVIEW: "refresh"
    METHOD_NOT_ALLOWED: 'Kitendo hiki hakipatikani hapa. Onyesha upya ukurasa ujaribu tena.', // REVIEW
    CONFLICT: 'Tayari kuna rekodi yenye taarifa hizi. Angalia rekodi zilizopo ujaribu tena.',
    PAYLOAD_TOO_LARGE: 'Faili hili ni kubwa mno. Chagua dogo zaidi ujaribu tena.', // REVIEW
    UNSUPPORTED_MEDIA_TYPE: 'Aina hii ya faili haiwezi kutumwa hapa. Chagua faili jingine.', // REVIEW
    UNPROCESSABLE: 'Baadhi ya taarifa hazipo au zinahitaji kurekebishwa. Angalia sehemu za fomu ujaribu tena.',
    RATE_LIMITED: 'Majaribio mengi sana. Subiri kidogo, kisha ujaribu tena.',
    INTERNAL_ERROR: 'Kuna hitilafu upande wetu. Tafadhali jaribu tena.', // REVIEW
    UPSTREAM_ERROR: 'Huduma tunayoitegemea haikujibu. Tafadhali jaribu tena baadaye kidogo.', // REVIEW
    SERVICE_UNAVAILABLE: 'Huduma haipatikani kwa muda. Tafadhali jaribu tena baadaye kidogo.',

    // Account
    INVALID_CREDENTIALS: 'Namba ya simu au barua pepe na nenosiri havilingani. Viangalie ujaribu tena. Kama ulialikwa, washa akaunti yako kupitia kiungo cha mwaliko kwanza.',
    ACCOUNT_DISABLED: 'Akaunti hii imezimwa. Wasiliana na mwenye shamba au msimamizi.',
    PASSWORD_RESET_REQUIRED: 'Weka nenosiri jipya kuendelea.',
    PHONE_VERIFICATION_REQUIRED: 'Thibitisha namba yako ya simu kuendelea.',
    WEAK_PASSWORD: 'Chagua nenosiri imara zaidi.',
    PASSWORD_MISMATCH: 'Manenosiri hayafanani.',
    INVALID_CURRENT_PASSWORD: 'Hilo si nenosiri lako la sasa.', // REVIEW
    INVALID_PHONE: 'Weka namba ya simu ya Kenya, kwa mfano 0712 345 678.',
    PHONE_REQUIRED: 'Ongeza namba yako ya simu kuendelea.',
    EMAIL_REQUIRED: 'Ongeza barua pepe yako kuendelea.', // REVIEW
    PHONE_IN_USE: 'Akaunti nyingine tayari inatumia nambari hii ya simu.', // REVIEW
    EMAIL_IN_USE: 'Akaunti nyingine tayari inatumia barua pepe hii.', // REVIEW
    NAME_REQUIRED: 'Andika jina.', // REVIEW
    NAME_IS_PHONE: 'Andika jina, si namba ya simu.', // REVIEW
    MEMBER_ROLE_REQUIRED: 'Chagua jukumu la mtu huyu.', // REVIEW
    MEMBER_ROLE_NOT_ASSIGNABLE: 'Huwezi kutoa jukumu hili. Chagua mojawapo ya majukumu yaliyotolewa.', // REVIEW
    DUPLICATE_ACCOUNT: 'Tayari kuna akaunti yenye taarifa hizi. Ingia badala yake.', // REVIEW
    DUPLICATE_FIELD: 'Akaunti nyingine tayari inatumia namba hii ya simu au barua pepe hii.', // REVIEW
    PHONE_ALREADY_VERIFIED: 'Namba hii ya simu tayari imethibitishwa.',
    EMAIL_ALREADY_VERIFIED: 'Barua pepe hii tayari imethibitishwa.', // REVIEW
    RESET_TOKEN_INVALID: 'Kiungo hiki cha kubadilisha si sahihi au kimeisha muda. Omba kipya.',
    VERIFICATION_TOKEN_INVALID: 'Kiungo hiki cha kuthibitisha si sahihi au kimeisha muda.',
    SIGNUP_SESSION_EXPIRED: 'Kuingia kwa Google kumechukua muda mrefu. Tafadhali endelea na Google tena.',
    LAST_LOGIN_METHOD: 'Hii ndiyo njia yako pekee ya kuingia, kwa hiyo haiwezi kuondolewa. Ongeza njia nyingine kwanza.', // REVIEW
    CHANNEL_DISABLED: 'Chaguo hilo halipatikani kwa sasa. Chagua jingine.',
    FORBIDDEN_TARGET: 'Huwezi kufanya hivi kwa akaunti hiyo.', // REVIEW
    INVALID_FARM: 'Shamba hilo si sehemu ya akaunti yako.',
    BOOTSTRAP_UNAVAILABLE: 'Uwekaji wa mwanzo wa mfumo haupatikani tena. Ingia kwa akaunti ya msimamizi wa mfumo.', // REVIEW
    INVALID_BOOTSTRAP_KEY: 'Msimbo wa kuweka mmiliki haukuweza kuthibitishwa. Angalia msimbo uliopewa na msimamizi wa mfumo ujaribu tena.', // REVIEW
    GOOGLE_UNAVAILABLE: 'Kuingia kwa Google hakupatikani kwa sasa. Ingia kwa namba ya simu badala yake.',
    GOOGLE_CANCELLED: 'Kuingia kwa Google kumesitishwa.',
    GOOGLE_STATE_MISMATCH: 'Jaribio hilo la kuingia limepitwa na muda. Tafadhali endelea na Google tena.',
    GOOGLE_EMAIL_UNVERIFIED: 'Barua pepe yako ya Google bado haijathibitishwa. Ithibitishe kwa Google, au ingia kwa namba ya simu.',
    GOOGLE_ALREADY_LINKED: 'Akaunti hii ya Google tayari imeunganishwa na akaunti nyingine ya Maziwa Smart.',

    // Platform admin
    MFA_REQUIRED: 'Kamilisha kuingia kwa hatua mbili kuendelea.', // REVIEW
    MFA_NOT_AVAILABLE: 'Kuingia kwa hatua mbili ni kwa msimamizi wa mfumo tu.', // REVIEW
    MFA_NOT_CONFIGURED: 'Kuingia kwa hatua mbili bado hakujawekwa kwenye seva. Muombe anayesimamia seva akuwekee.', // REVIEW
    MFA_ALREADY_ENROLLED: 'Programu ya uthibitishaji tayari imewekwa kwa akaunti hii.', // REVIEW
    MFA_ENROLLMENT_NOT_STARTED: 'Anza kuweka tena upate msimbo mpya.', // REVIEW
    MFA_NOT_ENROLLED: 'Weka programu ya uthibitishaji kwanza.', // REVIEW
    MFA_INVALID_CODE: 'Msimbo huo si sahihi. Hakikisha saa ya simu yako iko sawa, kisha ujaribu tena.', // REVIEW
    PLATFORM_SCOPE: 'Akaunti ya msimamizi wa mfumo haiwezi kutumia kurasa za shamba.', // REVIEW
    PLATFORM_ADMIN_REQUIRED: 'Msimamizi wa mfumo pekee ndiye anaweza kufanya hivi.', // REVIEW

    // Demo
    DEMO_UNAVAILABLE: 'Shamba la majaribio linaandaliwa. Tafadhali jaribu tena baada ya dakika moja.', // REVIEW

    // Requests
    INVALID_IDEMPOTENCY_KEY: 'Haikuweza kuhifadhiwa. Tafadhali jaribu tena.',
    IDEMPOTENCY_KEY_REUSED: 'Taarifa zilibadilika wakati uhifadhi wa kwanza ukiendelea kutumwa. Angalia rekodi, kisha uhifadhi tena.',
    IDEMPOTENCY_IN_PROGRESS: 'Bado inahifadhiwa. Subiri kidogo kabla ya kujaribu tena.',
    INVALID_PERIOD: 'Chagua wiki, mwezi au mwaka.', // REVIEW
    INVALID_ANCHOR: 'Chagua tarehe sahihi.', // REVIEW
    INVALID_LEVELS: 'Jumla hizi hazikuweza kupakiwa. Onyesha upya ukurasa ujaribu tena.', // REVIEW

    // Farm records
    DUPLICATE_MILK_ENTRY: 'Ng’ombe huyu tayari ana rekodi ya maziwa ya tarehe na kipindi hicho. Hariri rekodi hiyo badala yake.',
    WITHDRAWAL_ACTIVE: 'Maziwa ya ng’ombe huyu yako kwenye kipindi cha kusubiri dawa. Toa sababu ili kuyaruhusu.', // REVIEW
    INSUFFICIENT_STOCK: 'Hakuna akiba ya kutosha. Ongeza akiba au tumia kiasi kidogo.',
    STOCK_CHANGE_REQUIRES_MOVEMENT: 'Akiba inabadilika kupitia Ongeza Akiba, Tumia au Hesabu ya Akiba tu, ili kila badiliko lirekodiwe.', // REVIEW
    ITEM_IN_USE: 'Bidhaa hii inatumika kwenye michanganyiko, bechi au historia ya akiba, kwa hiyo haiwezi kufutwa. Iweke kando badala yake ili ifichwe na historia yake ibaki.', // REVIEW: "archive" = weka kando
    CUSTOMER_HAS_HISTORY: 'Mteja huyu ana usambazaji au malipo yaliyorekodiwa, kwa hiyo hawezi kufutwa. Mweke kando badala yake.', // REVIEW
    CUSTOMER_HAS_BALANCE: 'Mteja huyu bado ana salio. Lilipe au lifute kabla ya kumfuta.', // REVIEW
    STATEMENT_LINK_INVALID: 'Kiungo hiki cha taarifa ya akaunti hakipatikani tena. Omba shamba kiungo kipya.', // REVIEW
    ATTACHMENT_LIMIT: 'Rekodi hii tayari ina picha nyingi zaidi za risiti zinazoruhusiwa. Ondoa moja kuongeza nyingine.',

    // Staff
    HAS_HISTORY: 'Mfanyakazi huyu ana rekodi, kwa hiyo hawezi kufutwa. Mwondoe kazini badala yake.', // REVIEW
    LOAN_OUTSTANDING: 'Mfanyakazi huyu bado anadaiwa mkopo. Rekodi malipo, au uyakate kwenye mshahara wa mwisho, kabla hajaondoka.', // REVIEW
    EMPLOYEE_OFFBOARDED: 'Huwezi kumpa mkopo mtu aliyekwisha ondoka.', // REVIEW: "advance"
    ALREADY_OFFBOARDED: 'Mfanyakazi huyu tayari ameondoka.',
    BALANCE_CHANGE_REQUIRES_ADVANCE: 'Badilisha salio la mkopo kwa kutoa mkopo au kurekodi malipo.', // REVIEW
    PAYROLL_NOT_FINALIZED: 'Hati za mishahara zitapatikana mishahara ikishakamilishwa.', // REVIEW: "payslips"

    // Files
    STORAGE_UNAVAILABLE: 'Faili halikuweza kuhifadhiwa, kwa hiyo hakuna kilichohifadhiwa. Tafadhali jaribu tena.', // REVIEW
    STORAGE_NOT_CONFIGURED: 'Kupakia faili bado hakujawekwa kwenye seva, kwa hiyo hakuna kilichohifadhiwa.', // REVIEW
    FILE_NOT_AVAILABLE: 'Faili hili halipatikani.', // REVIEW

    // Subscription payment by M-Pesa (backend Phase 4, P5).
    SUBSCRIPTION_PAYMENT_PENDING: 'Kuna malipo yanayosubiri jibu kwenye simu. Angalia simu, au jaribu tena baada ya dakika chache.', // REVIEW
    MPESA_REQUEST_FAILED: 'M-Pesa haikuweza kuanzisha malipo. Hakuna pesa iliyokatwa; tafadhali jaribu tena.', // REVIEW
    MPESA_PHONE_REJECTED: NOT_MPESA,
    MPESA_NOT_CONFIGURED: 'Malipo ya M-Pesa hayapatikani kwa sasa. Tafadhali jaribu tena baadaye.', // REVIEW
    MANUAL_PAYMENT_NOT_CONFIGURED: 'Maelezo ya malipo bado hayajawekwa. Tafadhali jaribu tena baadaye.', // REVIEW
    PAYMENT_CLAIM_PENDING: 'Nambari ya M-Pesa tayari inasubiri kuthibitishwa. Unaweza kutuma nyingine ikishakaguliwa.', // REVIEW
    PAYMENT_CLAIM_DUPLICATE_CODE: 'Nambari hii ya M-Pesa imeshatumwa.', // REVIEW
    PAYMENT_CLAIM_BELOW_QUOTE: 'Kiasi ni kidogo kuliko bei ya mpango.', // REVIEW
    PAYMENT_CLAIM_ALREADY_DECIDED: 'Malipo haya yameshathibitishwa au kukataliwa.', // REVIEW
  },

  reference: (requestId) => `Namba ya kumbukumbu: ${requestId}`, // REVIEW
  fileUnavailable: 'Faili halipatikani', // REVIEW

  plan: {
    SUBSCRIPTION_READ_ONLY: 'Hili halikuhifadhiwa. Usajili wa shamba lako umeisha, kwa hiyo rekodi zinaweza kutazamwa lakini si kubadilishwa. Rekodi zako ziko salama.', // REVIEW
    SUBSCRIPTION_NOT_STARTED: 'Hili halikuhifadhiwa. Shamba lako linaanza mmiliki atakapothibitisha namba yake ya simu; hadi hapo unaweza kutazama rekodi lakini si kuzibadilisha.', // REVIEW
    DEMO_READ_ONLY: `Hili ni shamba la majaribio. ${SIGN_UP.sw.label} ili kuhifadhi rekodi zako.`, // REVIEW
    DEMO_FEATURE_UNAVAILABLE: `Hili halipatikani kwenye shamba la majaribio. ${SIGN_UP.sw.label} ili ulitumie.`, // REVIEW
  },

  offline: {
    queued: 'Imehifadhiwa kwenye simu hii. Itatumwa ukirudi mtandaoni.',
    failed: (whatDidNotHappen) => `Hakuna mtandao. ${whatDidNotHappen} Jaribu tena ukirudi mtandaoni.`,
  },

  fieldReasons: {
    required: 'Hii inahitajika.',
    invalid: 'Angalia thamani hii.',
    too_long: 'Hii ni ndefu mno.',
    is_phone: 'Andika jina, si namba ya simu.', // REVIEW
    not_assignable: 'Huwezi kutoa jukumu hili. Chagua mojawapo ya majukumu yaliyotolewa.', // REVIEW
    too_short: 'Hii ni fupi mno.',
    too_large: 'Hii ni kubwa mno.',
    too_small: 'Hii ni ndogo mno.',
    must_be_positive: 'Weka namba iliyo juu ya 0.',
    in_future: 'Tarehe hii haiwezi kuwa ya baadaye.',
    duplicate: 'Hii tayari inatumika.',
    not_found: 'Hii haipo tena. Chagua nyingine.',
    not_mpesa: NOT_MPESA,
    below_quote: 'Hiki ni kidogo kuliko bei ya mpango.', // REVIEW
  },
  rules: {
    required: 'Sehemu hii inahitajika',
    email: 'Tafadhali weka barua pepe sahihi',
    minLength: (min) => `Angalau herufi ${min} zinahitajika`,
    maxLength: (max) => `Zisizidi herufi ${max}`,
    numeric: 'Tafadhali weka namba sahihi',
    positiveNumber: 'Lazima iwe namba kubwa kuliko 0',
    date: 'Tafadhali weka tarehe sahihi',
    futureDate: 'Tarehe lazima iwe ya baadaye',
    pastDate: 'Tarehe lazima iwe ya leo au iliyopita',
    phoneNumber: 'Tafadhali weka namba ya simu sahihi',
    checkForm: 'Tafadhali angalia makosa kwenye fomu',
    mpesaCode: 'Namba za M-Pesa zina herufi na tarakimu 10, kwa mfano SBK7X2Y9QZ. Nakili kutoka kwenye SMS ya M-Pesa.',
  },
  checkField: 'Angalia sehemu hii.',
  checkRow: 'Angalia safu hii.', // REVIEW
};
