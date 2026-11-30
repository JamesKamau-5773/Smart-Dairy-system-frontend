/**
 * Kiswahili text for the home page sections. Same keys and list lengths as landing.en.js.
 * DRAFT: every line marked REVIEW needs a native speaker before Kiswahili is published
 * (PUBLISHED_LOCALES in src/site/config.js). App screen names match the app's own Kiswahili
 * (src/i18n/shell.sw.js); "AI" is kept, as farmers and vets say it.
 */
export const landingCopy = {
  hero: {
    title: 'Jua kila ng’ombe anakuletea kiasi gani.', // REVIEW: "Know what every cow earns you."
    intro: 'Maziwa Smart inageuza rekodi zako za kila siku za maziwa, uzazi na mauzo kuwa majibu wazi: ng’ombe gani wanalipa, gani wanakugharimu, na nani bado anakudai pesa. Kwenye simu yako, hata bila mtandao.', // REVIEW
    liveNote: 'Huhitaji kadi wala M-Pesa kuanza. Kiingereza na Kiswahili.', // REVIEW
  },

  outcomes: [
    { title: 'Jua ng’ombe wanaokulipa', text: 'Ona lita za kila ng’ombe na jinsi leo inavyolinganishwa na siku zake 7 zilizopita.' }, // REVIEW
    { title: 'Mgundue ng’ombe mgonjwa mapema', text: 'Maziwa yakipungua ghafla unaonyeshwa, ili umwite daktari wa mifugo mapema.' }, // REVIEW
    { title: 'Usiuze kamwe maziwa yaliyozuiliwa', text: 'Maziwa ya ng’ombe aliyezuiliwa yanabaki yamefungwa hadi yaruhusiwe.' }, // REVIEW
    { title: 'Lipwa kila shilingi', text: 'Salio la kila mnunuzi, la sasa, pamoja na taarifa za kutuma.' }, // REVIEW
    { title: 'Usikose joto wala kuzaa', text: 'Joto, upandishaji, vipimo vya mimba na kuzaa mahali pamoja.' }, // REVIEW
    { title: 'Shamba lako linaenda vizuri ukiwa haupo', text: 'Ona nani alikamua, nani alirekodi, na kila mfanyakazi anaweza kufungua nini.' }, // REVIEW
  ],

  liveClosing: 'Endesha shamba lako la maziwa kama biashara, kuanzia takriban bei ya lita moja ya maziwa kwa siku.', // REVIEW

  // A drawing of the app with fixed sample figures; it never calls the API.
  dashboardPreview: {
    eyebrow: 'Dashibodi', // REVIEW
    title: 'Shamba lako lote kwenye skrini moja', // REVIEW
    intro: 'Fungua Maziwa Smart kwenye kompyuta ofisini au simu bandani. Kila mtu shambani anaona rekodi zilezile.', // REVIEW
    label: 'Dashibodi ya Maziwa Smart kwenye kompyuta na skrini ya kurekodi maziwa kwenye simu, ikionyeshwa kwa data ya mfano', // REVIEW
    workspaceLabel: 'Shamba linalotumika', // REVIEW: as in the app
    menu: [
      { items: ['Dashibodi'] }, // REVIEW: as in the app
      { group: 'Shughuli', items: ['Rekodi za Maziwa', 'Matumizi ya Maziwa', 'Ratiba ya Kila Siku', 'Kazi za Shambani'] }, // REVIEW: as in the app
      { group: 'Mifugo', items: ['Daftari la Ng’ombe', 'AI na Mimba', 'Rekodi za Matibabu', 'Tahadhari za Maziwa Kupungua'] }, // REVIEW: as in the app
      { group: 'Lishe', items: ['Mpangaji wa Lishe', 'Michanganyiko ya Chakula'] }, // REVIEW
      { group: 'Fedha na Mauzo', items: ['Orodha ya Wanunuzi'] }, // REVIEW: as in the app
    ],
    page: 'Dashibodi', // REVIEW
    status: 'Mtandaoni', // REVIEW: as in the app
    role: 'Mkulima', // REVIEW
    heading: 'Muhtasari wa Siku', // REVIEW
    subheading: 'Habari ya mchana', // REVIEW
    sampleLabel: 'Data ya mfano', // REVIEW
    summary: ['Mapato ya mauzo', 'Gharama ya chakula leo', 'Faida ya siku'], // REVIEW
    stats: [
      { label: 'Maziwa yote (leo)', unit: 'Lita' }, // REVIEW
      { label: 'Maziwa ya kuuzwa (leo)', unit: 'Lita' }, // REVIEW
      { label: 'Maziwa yaliyouzwa (leo)', unit: 'Lita' }, // REVIEW
      { label: 'Maziwa yaliyobaki', unit: 'Lita' }, // REVIEW
      { label: 'Ng’ombe waliokamuliwa', unit: 'Ng’ombe' }, // REVIEW
      { label: 'Wastani kwa ng’ombe', unit: 'L/ng’ombe' }, // REVIEW
      { label: 'Faida kwa lita', unit: 'KES' }, // REVIEW
    ],
    trend: {
      title: 'Mwenendo wa Uzalishaji wa Maziwa', // REVIEW
      ranges: ['Siku 30', 'Siku 90', 'Muda wote'], // REVIEW
      xLabels: ['13 Okt', '20 Okt', '27 Okt', '3 Nov', 'Leo'], // REVIEW
    },
    phone: {
      eyebrow: 'Ukamuaji wa asubuhi', // REVIEW
      title: 'Rekodi maziwa', // REVIEW
      button: 'Hifadhi ukamuaji', // REVIEW
      status: 'Nje ya mtandao · itatumwa baadaye', // REVIEW
    },
  },

  showcase: {
    title: 'Shamba lako lote la maziwa, kwenye programu moja', // REVIEW
    intro: 'Maziwa, pesa, mifugo na lishe, jinsi unavyoendesha shamba lako tayari.', // REVIEW
    tabsLabel: 'Maziwa Smart inafanya nini', // REVIEW
    tabs: [
      {
        tab: 'Maziwa', // REVIEW
        headline: 'Jua kila lita, kila siku', // REVIEW
        benefits: [
          'Rekodi maziwa ya kila ng’ombe, asubuhi na jioni.', // REVIEW
          'Ona jumla za kila siku na rekodi zilizothibitishwa.', // REVIEW
          'Gundua maziwa yakipungua mapema, kabla hayajakugharimu.', // REVIEW
        ],
        screens: [
          'Skrini ya rekodi za maziwa za kila siku ikionyesha lita zilizorekodiwa kwa kila ng’ombe katika ukamuaji wa asubuhi na jioni', // REVIEW
          'Chati ya mwenendo wa uzalishaji wa maziwa ikionyesha jumla ya maziwa ya shamba kila siku kwa muda', // REVIEW
        ],
      },
      {
        tab: 'Pesa', // REVIEW
        headline: 'Jua nani anadaiwa', // REVIEW: "Know who owes you"
        benefits: [
          'Salio la kila mnunuzi kwa haraka.', // REVIEW
          'Bei iliyokubaliwa kwa kila mnunuzi.', // REVIEW
          'Taarifa za maziwa zinatumwa kwenye WhatsApp.', // REVIEW
        ],
        screens: [
          'Skrini ya orodha ya wanunuzi ikionyesha wanunuzi wa maziwa pamoja na bei yao na salio wanalodaiwa', // REVIEW
        ],
      },
      {
        tab: 'Mifugo', // REVIEW
        headline: 'Usikose joto tena', // REVIEW
        benefits: [
          'Arifa za ng’ombe walio kwenye joto, pamoja na muda wa kuwaangalia tena.', // REVIEW
          'Rekodi kila huduma ya AI na fahali aliyetumika.', // REVIEW
          'Vipimo vya daktari vinavyosubiri na tarehe za kuzaa zinazotarajiwa.', // REVIEW
        ],
        screens: [
          'Skrini ya AI na mimba ikionyesha arifa ya ng’ombe aliye kwenye joto na orodha ya vipimo vya daktari vinavyosubiri', // REVIEW
        ],
      },
      {
        tab: 'Lishe', // REVIEW
        headline: 'Lisha kila ng’ombe kiasi sahihi', // REVIEW
        benefits: [
          'Lengo la maziwa la kila siku kwa kila ng’ombe.', // REVIEW
          'Kilo kwa kila ng’ombe na kwa kila mlo kwa kila kundi.', // REVIEW
          'Makundi ya ng’ombe wanaokamuliwa, ng’ombe waliokauka, ndama na mitamba.', // REVIEW
        ],
        screens: [
          'Skrini ya makundi ya ulishaji ikionyesha kilo za chakula kwa kila ng’ombe katika kila kundi', // REVIEW
          'Skrini ya malengo ya ng’ombe ikionyesha lengo la maziwa la kila siku kwa kila ng’ombe', // REVIEW
        ],
      },
    ],
  },

  steps: {
    title: 'Anza kwa hatua tatu', // REVIEW
    items: [
      { title: 'Fungua shamba lako', text: 'Jisajili kwa simu yako kwa dakika chache.' }, // REVIEW
      { title: 'Ongeza ng’ombe wako', text: 'Weka jina au namba ya hereni ya kila ng’ombe. Ongeza wafanyakazi wako kama unao.' }, // REVIEW
      { title: 'Rekodi ukamuaji unaofuata', text: 'Rekodi lita za kila ng’ombe na uone rekodi zako zikiongezeka tangu siku ya kwanza.' }, // REVIEW
    ],
  },

  faq: {
    title: 'Maswali yanayoulizwa mara kwa mara', // REVIEW
    items: [
      {
        q: 'Maziwa Smart ni nini?', // REVIEW
        a: 'Maziwa Smart ni programu ya kusimamia shamba la maziwa iliyotengenezwa kwa ajili ya wakulima wa Kenya. Inahifadhi rekodi zako za maziwa, taarifa za ng’ombe, tarehe za uzazi, lishe, wanunuzi na pesa mahali pamoja, kwenye simu au kompyuta yako.', // REVIEW
      },
      {
        q: 'Naweza kuijaribu kabla ya kujisajili?', // REVIEW
        a: 'Ndiyo. Gusa “Jaribu shamba la majaribio” ili utazame shamba la majaribio kwa muda, bila kufungua akaunti.', // REVIEW: must match the demo button (site.sw.js `demo`)
      },
      {
        q: 'Inafanya kazi bila intaneti?', // REVIEW
        a: 'Ndiyo. Unaweza kurekodi maziwa na kazi nyingine za kila siku hata mtandao ukiwa haupo. Maziwa Smart huhifadhi rekodi kwenye simu yako na kuzituma yenyewe ukirudi mtandaoni.', // REVIEW
      },
      {
        q: 'Je, ninahitaji kompyuta?', // REVIEW
        a: 'Hapana. Maziwa Smart inafanya kazi kwenye kivinjari cha simu janja yoyote. Unaweza kuiweka kwenye skrini ya mwanzo na kuifungua kama programu: kwenye Android kupitia menyu ya kivinjari, kwenye iPhone kupitia Share, kisha Add to Home Screen.', // REVIEW: iPhone menu names left in English, as the phone shows them
      },
      {
        q: 'Wafanyakazi wangu wanaweza kuitumia pia?', // REVIEW
        a: 'Ndiyo. Ongeza wakamuaji, wachungaji na makarani wako kama wafanyakazi. Kila mtu anaona tu kurasa ulizompa ruhusa.', // REVIEW
      },
      {
        q: 'Inafaa kwa chama cha ushirika?', // REVIEW
        a: 'Ndiyo. Chama cha ushirika kinaweza kuwasajili wakulima wanachama wake, na kila shamba linabaki na rekodi zake za faragha.', // REVIEW
      },
      {
        q: 'Naweza kumpa mnunuzi risiti?', // REVIEW
        a: 'Ndiyo. Kila malipo unayorekodi kwenye Daftari la Hesabu yana risiti unayoweza kuitazama, kuipakua kama PDF, au kuituma kutoka kwenye simu yako, kwa mfano kwenye WhatsApp.', // REVIEW: "Daftari la Hesabu" is the app's name for the Ledger
      },
      {
        q: 'Data ya shamba langu iko salama?', // REVIEW
        a: 'Rekodi za kila shamba zinatunzwa kando, na ni watu uliowaongeza kwenye shamba lako tu wanaoweza kuziona. Kila mtu anaingia kwa namba yake ya simu au barua pepe na nenosiri, au kwa Google.', // REVIEW
      },
      {
        q: 'Inapatikana kwa Kiswahili?', // REVIEW
        a: 'Ndiyo. Badilisha kati ya Kiingereza na Kiswahili kwenye skrini ya kuingia au kwenye menyu ya wasifu wako. Simu yako inakumbuka chaguo lako.', // REVIEW
      },
      {
        q: 'Inagharimu kiasi gani?', // REVIEW
        a: 'Unaweza kuanza bure leo. Tunakamilisha mipango yetu ya kulipia, na tutakujulisha kabla mpango wowote haujaanza. Tupigie au tutumie ujumbe WhatsApp ukitaka kuuliza kuhusu bei.', // REVIEW
      },
      {
        q: 'Ninaanzaje?', // REVIEW
        a: 'Fungua akaunti, ongeza ng’ombe wako, na uanze kurekodi maziwa siku hiyohiyo. Ukihitaji msaada wa kuanza, tupigie au tutumie ujumbe WhatsApp.', // REVIEW
      },
    ],
  },
};
