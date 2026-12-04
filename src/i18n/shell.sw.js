import { SIGN_UP } from './signUp';
import { plural } from './locale';
/**
 * Kiswahili for the app shell. Same keys as shell.en.js; anything missing falls back to English.
 * Lines marked REVIEW need checking by a native speaker before release.
 */

// "badiliko" (one change) / "mabadiliko" (changes), with matching agreement.
const saved = (count) => (count === 1 ? 'badiliko 1 lililohifadhiwa' : `mabadiliko ${count} yaliyohifadhiwa`); // REVIEW

export const shellCopy = {
  header: {
    openMenu: 'Fungua menyu',
    activeWorkspace: 'Shamba linalotumika',
    farmFallback: 'Shamba',
    roleUnknown: 'Haijulikani',
    noRole: 'Hana jukumu',
    language: 'Lugha',
    dataSaver: 'Okoa data',
    dataSaverHint: 'Inaficha picha za ng’ombe hadi uziguse na inasasisha mara chache, ili kuokoa data ya simu.',
    signOut: 'Toka',
    accountMenu: (name) => `Akaunti na mipangilio, ${name}`,
    pendingTitle: 'Mabadiliko bado hayajatumwa',
    pendingMessage: (pending, online) => {
      const changes = pending === 1 ? 'Badiliko 1 lililohifadhiwa kwenye simu hii bado halijatumwa. ' : `Mabadiliko ${pending} yaliyohifadhiwa kwenye simu hii bado hayajatumwa. `; // REVIEW
      return changes
        + (online
          ? 'Endelea kuwa umeingia kwa muda mfupi ili yatumwe. '
          : 'Endelea kuwa umeingia na yatatumwa ukirudi mtandaoni. ')
        + 'Ukitoka, yatabaki kwenye simu hii na yatatumwa utakapoingia tena hapa.';
    },
    signOutAnyway: 'Toka hata hivyo',
    staySignedIn: 'Baki ndani',
    roles: {
      SUPER_ADMIN: 'Msimamizi wa mfumo',
      ADMIN: 'Msimamizi',
      FARM_ADMIN: 'Msimamizi wa shamba',
      FARM_MANAGER: 'Meneja wa shamba',
      FARM_SUPERVISOR: 'Msimamizi wa kazi shambani', // REVIEW
      FARM_HAND: 'Mfanyakazi wa shamba',
      FARMER: 'Mkulima',
      VETERINARY_DOCTOR: 'Daktari wa mifugo',
    },
    titles: {
      dashboard: 'Dashibodi',
    },
  },

  nav: {
    mainLabel: 'Menyu kuu',
    closeMenu: 'Funga menyu',
    toggleSection: (title) => `Fungua au funga sehemu ya ${title}`,
    groups: {
      cooperative: 'Usimamizi wa Chama', // REVIEW: cooperative = chama cha ushirika
      operations: 'Shughuli za Kila Siku',
      herd: 'Mifugo',
      feeding: 'Ulishaji',
      finance: 'Fedha na Mauzo', // REVIEW: "Finance & Supply"
      reports: 'Ripoti',
      compliance: 'Usalama wa Maziwa', // REVIEW: "Compliance"
      hr: 'Wafanyakazi',
    },
    items: {
      memberOnboarding: 'Kusajili Wanachama',
      commandCenter: 'Dashibodi',
      production: 'Rekodi za Maziwa',
      milkUsage: 'Matumizi ya Maziwa',
      dailyRoutine: 'Ratiba ya Kila Siku',
      farmTasks: 'Kazi za Shambani',
      cowRegister: 'Daftari la Ng’ombe',
      breeding: 'AI na Mimba',
      medical: 'Rekodi za Matibabu',
      milkDrops: 'Tahadhari za Maziwa Kupungua',
      todayFeeding: 'Ulishaji wa Leo',
      feedDashboard: 'Akiba ya Chakula na Gharama',
      feedMixes: 'Michanganyiko ya Chakula',
      ingredients: 'Viambato',
      milkLab: 'Mpango wa Maziwa na Ulishaji', // REVIEW: "Milk Feeding Planner"
      unitHelpers: 'Vipimo vya Kienyeji', // REVIEW: local units such as kasuku, gorogoro
      farmSettings: 'Mipangilio ya Shamba', // REVIEW
      buyers: 'Orodha ya Wanunuzi',
      customers: 'Wateja',
      inventory: 'Bidhaa za Stoo', // REVIEW
      ledger: 'Daftari la Hesabu',
      farmReports: 'Ripoti za Shamba',
      customerValue: 'Thamani na Faida ya Wateja',
      cowProfit: 'Faida ya Kila Ng’ombe',
      milkInventory: 'Ripoti ya Akiba ya Maziwa',
      safety: 'Usalama wa Maziwa',
      staff: 'Daftari la Wafanyakazi',
      payroll: 'Mishahara',
    },
  },

  bottomNav: {
    label: 'Menyu ya chini',
    dashboard: 'Dashibodi',
    production: 'Maziwa',
    buyers: 'Wanunuzi',
    ledger: 'Hesabu',
  },

  offline: {
    title: 'Huna mtandao.',
    body: 'Rekodi za maziwa na kazi nyingine za kila siku zinahifadhiwa kwenye simu hii na kutumwa ukirudi mtandaoni. Malipo na mishahara yanahitaji intaneti.',
    waiting: (count) => `${saved(count)} ${count === 1 ? 'linasubiri' : 'yanasubiri'} kutumwa.`, // REVIEW
    needsAttention: (count) => (count === 1
      ? 'Badiliko 1 lililohifadhiwa halikuweza kutumwa na linahitaji uangalizi wako.'
      : `Mabadiliko ${count} yaliyohifadhiwa hayakuweza kutumwa na yanahitaji uangalizi wako.`), // REVIEW
    sending: (count) => `Umerudi mtandaoni. Inatuma ${saved(count)}…`,
    queued: (count) => `Inasubiri kutuma ${saved(count)}…`,
    held: {
      SIGN_IN: (count) => (count === 1
        ? 'Badiliko 1 lililohifadhiwa linasubiri uingie. Ingia ili lihifadhiwe.'
        : `Mabadiliko ${count} yaliyohifadhiwa yanasubiri uingie. Ingia ili yahifadhiwe.`), // REVIEW
      SUBSCRIPTION_NOT_STARTED: (count) => (count === 1
        ? 'Badiliko 1 lililohifadhiwa limebaki kwenye simu hii. Inasubiri mmiliki wa shamba athibitishe simu yake.'
        : `Mabadiliko ${count} yaliyohifadhiwa yamebaki kwenye simu hii. Inasubiri mmiliki wa shamba athibitishe simu yake.`), // REVIEW
      SUBSCRIPTION_READ_ONLY: (count) => (count === 1
        ? 'Badiliko 1 lililohifadhiwa limebaki kwenye simu hii hadi usajili wa shamba uhuishwe.'
        : `Mabadiliko ${count} yaliyohifadhiwa yamebaki kwenye simu hii hadi usajili wa shamba uhuishwe.`), // REVIEW
    },
    heldCanAct: {
      SUBSCRIPTION_NOT_STARTED: (count) => (count === 1
        ? 'Badiliko 1 lililohifadhiwa limebaki kwenye simu hii. Thibitisha simu yako ili lihifadhiwe.'
        : `Mabadiliko ${count} yaliyohifadhiwa yamebaki kwenye simu hii. Thibitisha simu yako ili yahifadhiwe.`), // REVIEW
      SUBSCRIPTION_READ_ONLY: (count) => (count === 1
        ? 'Badiliko 1 lililohifadhiwa limebaki kwenye simu hii. Huisha usajili ili lihifadhiwe.'
        : `Mabadiliko ${count} yaliyohifadhiwa yamebaki kwenye simu hii. Huisha usajili ili yahifadhiwe.`), // REVIEW
    },
    review: 'Angalia',
  },

  errorBoundary: {
    pageTitle: 'Ukurasa huu umeacha kufanya kazi',
    appTitle: 'Maziwa Smart imeacha kufanya kazi',
    message: 'Hili ni tatizo la programu, si kosa lako. Rekodi ulizohifadhi ziko salama, na chochote kilichohifadhiwa kwenye simu hii bado kitatumwa. Jaribu tena, au pakia upya programu.',
    tryAgain: 'Jaribu tena',
    reload: 'Pakia upya programu',
    keepsHappening: (phone) => `Hili linaendelea kutokea. Pakia upya programu, na ikiendelea, tupigie kwa ${phone}.`,
  },

  notFound: {
    title: 'Hatukupata ukurasa huo',
    message: 'Huenda kiungo ni cha zamani au kimeandikwa vibaya. Hakuna kilichobadilika kwenye shamba lako.',
    goToLogin: 'Nenda kuingia',
    goToDashboard: 'Nenda kwenye dashibodi yako',
    back: 'Rudi',
  },

  brand: {
    name: 'Maziwa Smart',
    endorsed: 'Maziwa Smart, inayoendeshwa na Jivu Systems', // REVIEW
    home: 'Ukurasa wa mwanzo wa Maziwa Smart', // REVIEW
  },

  subscription: {
    notStartedOwner: 'Thibitisha namba yako ya simu ili uanze kutumia shamba lako.', // REVIEW
    notStartedOwnerAction: 'Thibitisha namba ya simu', // REVIEW
    notStartedMember: 'Muombe mmiliki wa shamba athibitishe namba yake ya simu.', // REVIEW
    trial: (days) => {
      if (days == null) return 'Shamba lako liko kwenye kipindi cha majaribio bila malipo.'; // REVIEW
      return days <= 1
        ? 'Leo ni siku ya mwisho ya kipindi chako cha majaribio bila malipo.' // REVIEW
        : `Zimebaki siku ${days} kwenye kipindi chako cha majaribio bila malipo.`; // REVIEW
    },
    grace: (days) => (days == null || days <= 1
      ? 'Kipindi cha usajili kimeisha. Bado unaweza kuhifadhi rekodi leo.' // REVIEW
      : `Kipindi cha usajili kimeisha. Bado unaweza kuhifadhi rekodi kwa siku ${days}.`), // REVIEW
    askOwnerToRenew: 'Muombe mmiliki ahuishe usajili.', // REVIEW
    readOnlyOwner: 'Usajili wa shamba hili umeisha. Rekodi zinaweza kuonwa na kupakuliwa, lakini haziwezi kubadilishwa.', // REVIEW
    readOnlyMember: 'Usajili wa shamba hili umeisha. Muombe mmiliki ahuishe usajili.', // REVIEW
    howToPay: 'Jinsi ya kulipa', // REVIEW
    renew: 'Huisha usajili', // REVIEW
  },

  demo: {
    banner: 'Unatazama shamba la majaribio lenye data za mfano. Mabadiliko hayahifadhiwi.', // REVIEW
    endsIn: (time) => `Majaribio yanaisha baada ya ${time}`, // REVIEW
    minutes: (count) => `dak ${count}`, // REVIEW
    endingSoon: (minutes) => `Majaribio yako yanaisha baada ya dakika ${minutes}. ${SIGN_UP.sw.label} ili kuhifadhi rekodi zako.`, // REVIEW
    createFarm: SIGN_UP.sw.label, // REVIEW
    logIn: 'Ingia',
    expiredTitle: 'Muda wa shamba la majaribio umeisha', // REVIEW
    expiredMessage: `Vipindi vya majaribio ni vifupi. Anzisha majaribio tena, au ${SIGN_UP.sw.inSentence} ili kuhifadhi rekodi zako.`, // REVIEW
    restart: 'Anzisha majaribio tena', // REVIEW
    restarting: 'Inaanzisha…', // REVIEW
    backHome: 'Rudi mwanzo', // REVIEW
  },

  plan: {
    lockedTitle: (feature) => `${feature} haimo kwenye mpango wako`,
    lockedNamedPlan: (plan, feature) => `Mpango wako wa ${plan} haujumuishi ${feature}.`,
    lockedPlan: (feature) => `Mpango wako haujumuishi ${feature}.`,
    lockedUpgrade: 'Boresha mpango wako ili uitumie. Rekodi zako haziathiriwi.', // REVIEW: "boresha" = upgrade
    seePlans: 'Angalia mipango na uboreshe', // REVIEW
    callToUpgrade: 'Kuboresha mpango, tupigie kwa', // REVIEW
    areas: {
      dashboard: 'Dashibodi',
      production: 'Rekodi za maziwa',
      tasks: 'Kazi za kila siku',
      herd: 'Daftari la ng’ombe',
      breeding: 'Uzalishaji',
      medical: 'Rekodi za afya',
      feeding: 'Ulishaji',
      feed: 'Chakula na lishe',
      customers: 'Wanunuzi',
      finance: 'Daftari la hesabu',
      inventory: 'Bidhaa za stoo', // REVIEW
      reports: 'Ripoti',
      safety: 'Usalama wa maziwa',
      staff: 'Wafanyakazi',
      payroll: 'Mishahara',
      member_admin: 'Kusajili wanachama',
    },
  },

  // The app shell's banner stack on phones: the most serious notice shows, the rest fold into a line.
  bannerStack: {
    // REVIEW: "arifa" is the same in the singular and the plural, so both forms read alike.
    more: (count) => plural(count, { one: 'Arifa {n} zaidi', other: 'Arifa {n} zaidi' }),
    hide: 'Ficha arifa', // REVIEW
  },
};
