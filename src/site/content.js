/**
 * Everything a public page shows, for one page in one language: the language-neutral structure
 * defined here (icons, links, photos, the dashboard drawing's sample figures) joined with the
 * text in src/site/copy/. The section renderers in src/site/sections/ receive these values as
 * props and hold no text of their own; the JSON-LD is built from the same values, so visible
 * content and structured data never drift apart.
 *
 * Design: design-reference/landing-reference.dc.html
 */
import { APP_PATHS, LOCALES, SITE } from './config.js';
import { copyFor } from './copy/index.js';
import { LOCALE_CODES, PAGES, homePath, isIndexable, localePath } from './pages.js';

/**
 * @typedef {{ label: string, href: string }} Link
 * @typedef {{ label: string, action: string }} ActionButton  Rendered as a <button data-action>. See landing.js.
 * @typedef {{
 *   name: string,
 *   alt: string,
 *   width: number,
 *   height: number,
 *   widths: number[],
 *   position?: string,
 *   source?: string,
 * }} Photo  A photo in public/ (`source`, default images/<name>.jpg). `npm run images` writes its `widths` variants to public/images/landing/.
 * @typedef {{ quote: string, name: string, location: string, herd: string }} Testimonial
 * @typedef {{
 *   name: string,
 *   audience: string,
 *   price?: number | null,
 *   period: string,
 *   features: string[],
 *   highlighted: boolean,
 * }} Plan  `price` is the monthly price in KES. Leave it out (or null) while undecided.
 * @typedef {{ title: string, text: string, icon: string, tone?: 'danger' }} FeatureCard
 */

/** Pairs structure entries with their text entries by position. */
const zip = (name, structure, texts, join = (item, text) => ({ ...item, ...text })) => {
  if (structure.length !== texts.length) {
    throw new Error(`src/site/copy: ${name} has ${texts.length} entries, the page has ${structure.length}.`);
  }
  return structure.map((item, index) => join(item, texts[index]));
};

/** The full-bleed photos. Alt text is per language (copy/site.*.js `photos`). */
export const PHOTOS = {
  hero: { name: 'calf', width: 1200, height: 1600, widths: [640, 960, 1200], position: 'center 58%' },
  testimonials: { name: 'testimonials-cows', width: 1600, height: 939, widths: [640, 1024, 1600], position: 'center 40%' },
  cta: { name: 'cta-cows-feeding', width: 1600, height: 843, widths: [640, 1024, 1600], position: 'center 45%' },
};

/**
 * Phone screenshots in the feature tabs, cropped to the app (no status or browser bars), from
 * public/images/showcase/. width/height are the source files' pixel size.
 */
const screen = (file) => ({ name: `showcase-${file}`, source: `images/showcase/${file}.jpg`, width: 738, height: 1292, widths: [360, 480, 738] });

/** Every photo the pages use, for `npm run images` and its test. */
export const SHOWCASE_SCREENS = ['milklog', 'trend', 'buyers', 'herd', 'feed', 'goals'].map(screen);
const screens = (...files) => files.map((file) => SHOWCASE_SCREENS.find((item) => item.name === `showcase-${file}`));

/**
 * Plans, in the order the copy lists them. Prices are not decided yet: a plan without a price
 * shows the "Price coming soon" tag and is left out of the JSON-LD offers. Adding `price: 1500`
 * to a plan is the only change needed to publish it.
 * @type {Array<{ highlighted: boolean, price?: number | null }>}
 */
export const PLANS = [
  { highlighted: false },
  { highlighted: true },
  { highlighted: false },
];

// The landing page's section anchors, used by the header and footer links.
const SECTION = { features: 'features', product: 'product', stories: 'stories', pricing: 'pricing', faq: 'faq' };

// "Your whole farm on one screen": fixed sample figures, never farm data.
const DASHBOARD_SAMPLE = {
  address: 'maziwasmart.co.ke/dashboard',
  farm: 'Silato Farm',
  userName: 'Silato',
  summary: [
    { value: 'KES 2,160', tone: 'outlined' },
    { value: 'KES 980', tone: 'plain' },
    { value: 'KES 1,180', tone: 'tinted' },
  ],
  stats: [
    { value: '44.5' },
    { value: '42.0' },
    { value: '36.0' },
    { value: '6.0' },
    { value: '4' },
    { value: '11.1' },
    { value: '32.78', unitFirst: true },
  ],
  trend: {
    maxLitres: 60,
    yLabels: ['60 L', '45 L', '30 L', '15 L', '0 L'],
    litres: [43, 33, 21, 27, 31, 40, 46, 46, 44.5, 45, 45.5, 46, 43, 42, 48, 47, 47, 49, 26, 48, 44, 37, 38, 40, 40, 37, 36, 38, 42, 44.5],
  },
  phoneRows: [
    { cow: 'Sofia', litres: '13.0 L' },
    { cow: 'Princess', litres: '15.0 L' },
    { cow: 'Malkia', litres: '11.5 L', active: true },
  ],
};

const HERO_ICONS = ['devices', 'wifi-off', 'users'];
const PROBLEM_CARDS = [{ icon: 'notebook-pen' }, { icon: 'hand-coins' }, { icon: 'flame', tone: 'danger' }];
const SHOWCASE_TABS = [
  { id: 'milk', icon: 'milk', screens: screens('milklog', 'trend') },
  { id: 'money', icon: 'wallet', screens: screens('buyers') },
  { id: 'herd', icon: 'flame', screens: screens('herd') },
  { id: 'feed', icon: 'wheat', screens: screens('feed', 'goals') },
];
const MORE_FEATURE_CARDS = [{ icon: 'wifi-off' }, { icon: 'shield-check' }, { icon: 'calculator' }, { icon: 'users' }];
const STEP_CARDS = [{ icon: 'user-plus' }, { icon: 'clipboard-list' }, { icon: 'milk' }];

/** Contact links, built once from SITE. `email` is null while SITE.email is empty. */
const contactLinks = (text) => ({
  phone: { label: text.phone, value: SITE.phoneDisplay, href: `tel:${SITE.phone.replace(/\s+/g, '')}` },
  whatsapp: { label: text.whatsapp, value: SITE.phoneDisplay, href: `https://wa.me/${SITE.whatsapp}` },
  email: SITE.email ? { label: text.email, value: SITE.email, href: `mailto:${SITE.email}` } : null,
});

/**
 * Links to this page in the other languages. Shown when that version is published, or when this
 * one is a draft (so drafts can be reviewed side by side); a published page never links to a draft.
 */
const languageLinks = (page, locale, publishedLocales) => LOCALE_CODES
  .filter((other) => other !== locale)
  .filter((other) => isIndexable(page, other, publishedLocales) || !isIndexable(page, locale, publishedLocales))
  .map((other) => ({ label: LOCALES[other].name, href: localePath(page, other), lang: other, hreflang: LOCALES[other].htmlLang }));

/**
 * The content of one page in one language.
 * @param {import('./pages.js').Page} page
 * @param {string} locale
 * @param {{ publishedLocales?: readonly string[], pages?: readonly import('./pages.js').Page[] }} [options]
 */
export function pageContent(page, locale, { publishedLocales, pages: allPages = PAGES } = {}) {
  const { site, landing, pages } = copyFor(locale);
  const onHome = page.path === '/';
  const home = homePath(locale);
  const anchor = (id) => (onHome ? `#${id}` : `${home}#${id}`);
  const contact = contactLinks(site.contact);
  const start = { label: site.header.start, href: APP_PATHS.register };
  const login = { label: site.header.login, href: APP_PATHS.login };
  const demo = { label: site.demo, action: 'demo' };
  const photo = (key) => ({ ...PHOTOS[key], alt: site.photos[key] });
  const publishedContentPages = allPages.filter((other) => other.template === 'content' && isIndexable(other, locale, publishedLocales));

  return {
    page,
    locale,
    lang: LOCALES[locale].htmlLang,
    meta: pages[page.id],
    site,
    contact,
    demo,

    topBar: { tagline: site.topBar.tagline, location: SITE.address.display, phone: contact.phone, whatsapp: contact.whatsapp },
    header: {
      name: SITE.name,
      home,
      homeLabel: site.header.homeLabel(SITE.name),
      navLabel: site.nav.label,
      links: [
        { label: site.nav.features, href: anchor(SECTION.features) },
        { label: site.nav.stories, href: anchor(SECTION.stories) },
        { label: site.nav.pricing, href: anchor(SECTION.pricing) },
        { label: site.nav.faq, href: anchor(SECTION.faq) },
      ],
      languages: languageLinks(page, locale, publishedLocales),
      login,
      start,
    },

    hero: {
      ...landing.hero,
      start,
      highlights: zip('landing.hero.highlights', HERO_ICONS, landing.hero.highlights, (icon, text) => ({ icon, text })),
    },
    heroPhoto: photo('hero'),

    dashboardPreview: {
      eyebrow: landing.dashboardPreview.eyebrow,
      title: landing.dashboardPreview.title,
      intro: landing.dashboardPreview.intro,
      label: landing.dashboardPreview.label,
      address: DASHBOARD_SAMPLE.address,
      workspaceLabel: landing.dashboardPreview.workspaceLabel,
      farm: DASHBOARD_SAMPLE.farm,
      // The first entry is the open page.
      menu: landing.dashboardPreview.menu.map((group, index) => (index === 0 ? { ...group, active: group.items[0] } : group)),
      page: landing.dashboardPreview.page,
      status: landing.dashboardPreview.status,
      user: { name: DASHBOARD_SAMPLE.userName, role: landing.dashboardPreview.role },
      heading: landing.dashboardPreview.heading,
      subheading: landing.dashboardPreview.subheading,
      sampleLabel: landing.dashboardPreview.sampleLabel,
      summary: zip('landing.dashboardPreview.summary', DASHBOARD_SAMPLE.summary, landing.dashboardPreview.summary, (item, label) => ({ label, ...item })),
      stats: zip('landing.dashboardPreview.stats', DASHBOARD_SAMPLE.stats, landing.dashboardPreview.stats, (item, text) => ({ label: text.label, value: item.value, unit: text.unit, ...(item.unitFirst && { unitFirst: true }) })),
      trend: {
        title: landing.dashboardPreview.trend.title,
        ranges: landing.dashboardPreview.trend.ranges,
        maxLitres: DASHBOARD_SAMPLE.trend.maxLitres,
        yLabels: DASHBOARD_SAMPLE.trend.yLabels,
        xLabels: landing.dashboardPreview.trend.xLabels,
        litres: DASHBOARD_SAMPLE.trend.litres,
      },
      phone: {
        eyebrow: landing.dashboardPreview.phone.eyebrow,
        title: landing.dashboardPreview.phone.title,
        rows: DASHBOARD_SAMPLE.phoneRows,
        button: landing.dashboardPreview.phone.button,
        status: landing.dashboardPreview.phone.status,
      },
    },

    problems: {
      title: landing.problems.title,
      items: zip('landing.problems.items', PROBLEM_CARDS, landing.problems.items, (card, text) => ({ icon: card.icon, ...text, ...(card.tone && { tone: card.tone }) })),
    },

    showcase: {
      title: landing.showcase.title,
      intro: landing.showcase.intro,
      tabsLabel: landing.showcase.tabsLabel,
      start,
      tabs: zip('landing.showcase.tabs', SHOWCASE_TABS, landing.showcase.tabs, (tab, text) => ({
        id: tab.id,
        tab: text.tab,
        icon: tab.icon,
        headline: text.headline,
        benefits: text.benefits,
        screens: zip(`landing.showcase.tabs[${tab.id}].screens`, tab.screens, text.screens, (shot, alt) => ({ ...shot, alt })),
      })),
    },

    moreFeatures: {
      title: landing.moreFeatures.title,
      items: zip('landing.moreFeatures.items', MORE_FEATURE_CARDS, landing.moreFeatures.items, (card, text) => ({ icon: card.icon, ...text })),
    },

    steps: {
      title: landing.steps.title,
      items: zip('landing.steps.items', STEP_CARDS, landing.steps.items, (card, text) => ({ icon: card.icon, ...text })),
    },

    faq: landing.faq,

    testimonials: {
      eyebrow: landing.testimonials.eyebrow,
      title: landing.testimonials.title,
      intro: landing.testimonials.intro,
      quoteLang: landing.testimonials.quotesLang === locale ? null : landing.testimonials.quotesLang,
      items: landing.testimonials.items,
    },
    testimonialsPhoto: photo('testimonials'),

    plans: zip('landing.plans', PLANS, landing.plans, (plan, text) => ({ ...text, ...plan })),
    pricing: {
      ...landing.pricing,
      start: { label: landing.pricing.start, href: APP_PATHS.register },
      ask: { label: landing.pricing.ask, href: contact.whatsapp.href },
    },

    closingCta: {
      title: site.closingCta.title,
      intro: site.closingCta.intro,
      start: { label: site.closingCta.start, href: APP_PATHS.register },
      chat: { label: site.closingCta.chat, href: contact.whatsapp.href },
    },
    ctaPhoto: photo('cta'),

    footer: {
      blurb: site.footer.blurb,
      tags: [...site.footer.tags, SITE.address.display],
      columns: [
        {
          title: site.footer.product.title,
          links: [
            { label: site.footer.product.features, href: anchor(SECTION.features) },
            { label: site.footer.product.dashboard, href: anchor(SECTION.product) },
            { label: site.footer.product.stories, href: anchor(SECTION.stories) },
            { label: site.footer.product.pricing, href: anchor(SECTION.pricing) },
            { label: site.footer.product.faq, href: anchor(SECTION.faq) },
            ...publishedContentPages.map((other) => ({ label: pages[other.id].navLabel, href: localePath(other, locale) })),
          ],
        },
        {
          title: site.footer.getStarted.title,
          links: [
            { label: site.footer.getStarted.start, href: APP_PATHS.register },
            demo,
            { label: site.footer.getStarted.login, href: APP_PATHS.login },
          ],
        },
      ],
      contacts: [
        { ...contact.phone, icon: 'phone', mono: true },
        { ...contact.whatsapp, icon: 'message-circle', mono: true },
        ...(contact.email ? [{ ...contact.email, icon: 'mail' }] : []),
      ],
      rights: site.footer.rights,
      // Hidden until the pages exist: a link renders only when it has an href.
      legal: [
        { label: site.footer.legal.privacy, href: null },
        { label: site.footer.legal.terms, href: null },
      ],
    },
  };
}
