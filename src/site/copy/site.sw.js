/**
 * Kiswahili text shared by every public page. Same keys as site.en.js.
 * DRAFT: every line marked REVIEW needs a native speaker before Kiswahili is published
 * (PUBLISHED_LOCALES in src/site/config.js). Terms follow the app's own Kiswahili (src/i18n/*.sw.js).
 */
export const siteCopy = {
  summary: 'Programu ya kusimamia shamba la maziwa kwa wakulima wa Kenya: rekodi za maziwa, mifugo na uzazi, lishe, wanunuzi, fedha na wafanyakazi, na inafanya kazi bila mtandao.', // REVIEW
  skipLink: 'Ruka hadi maudhui', // REVIEW
  topBar: {
    tagline: 'Rekodi bora kwa mashamba ya maziwa ya Kenya', // REVIEW
  },
  contact: {
    phone: 'Tupigie', // REVIEW
    whatsapp: 'WhatsApp', // REVIEW: brand name, kept
    email: 'Barua pepe', // REVIEW
  },
  nav: {
    label: 'Menyu kuu', // REVIEW: accessible name of the main navigation
    features: 'Vipengele', // REVIEW
    stories: 'Wakulima', // REVIEW
    pricing: 'Bei', // REVIEW
    faq: 'Maswali', // REVIEW
  },
  cta: {
    create: 'Fungua shamba lako', // REVIEW: "Create your farm"
    trial: (days) => `Anza majaribio ya bure ya siku ${days}`, // REVIEW: "Start your 30-day free trial"
  },
  header: {
    homeLabel: (name) => `Ukurasa wa mwanzo wa ${name}`, // REVIEW
    login: 'Ingia', // REVIEW: as in the app
    menu: 'Menyu', // REVIEW: the phone header's menu button
  },
  demo: 'Jaribu shamba la majaribio', // REVIEW: the app calls the demo "shamba la majaribio"
  closingCta: {
    title: 'Weka daftari kando', // REVIEW. TRANSLATE: English text changed
    intro: 'Rekodi ukamuaji wa kesho asubuhi kwenye Maziwa Smart, uone kila lita, kila ng’ombe na kila shilingi mahali pamoja.', // REVIEW. TRANSLATE: English text changed
    chat: 'Ongea nasi kwenye WhatsApp', // REVIEW
  },
  footer: {
    blurb: 'Programu ya kusimamia shamba la maziwa kwa Kenya. Maziwa, mifugo, lishe na pesa mahali pamoja, kwenye kifaa chochote.', // REVIEW
    tags: ['Inafanya kazi bila mtandao', 'Simu, tableti, kompyuta'], // REVIEW
    product: {
      title: 'Bidhaa', // REVIEW: "Product"
      features: 'Vipengele', // REVIEW
      dashboard: 'Dashibodi', // REVIEW: as in the app
      stories: 'Hadithi za wakulima', // REVIEW
      faq: 'Maswali', // REVIEW
    },
    getStarted: {
      title: 'Anza', // REVIEW
      login: 'Ingia', // REVIEW
    },
    rights: 'Haki zote zimehifadhiwa.', // REVIEW
    legal: {
      privacy: 'Faragha', // REVIEW
      terms: 'Masharti', // REVIEW
    },
  },
  photos: {
    hero: 'Ndama wa maziwa mweusi na mweupe amesimama juu ya nyasi kavu ndani ya banda la shamba', // REVIEW
    testimonials: 'Ng’ombe wa maziwa wakichungulia kupitia reli ya kulishia ndani ya banda', // REVIEW
    cta: 'Ng’ombe wa maziwa wakila pamoja kwenye hori', // REVIEW
  },
  ogImageAlt: 'Programu ya Maziwa Smart ya kusimamia shamba la maziwa', // REVIEW
  llms: {
    register: 'Fungua akaunti ya shamba.', // REVIEW
    login: 'Ingia kwenye shamba lililopo.', // REVIEW
    demo: 'Tazama shamba la majaribio bila kufungua akaunti.', // REVIEW
  },
};
