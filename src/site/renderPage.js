import { closingCta } from './sections/closingCta.js';
import { contentPage } from './sections/contentPage.js';
import { dashboardPreview } from './sections/dashboardPreview.js';
import { faq } from './sections/faq.js';
import { hero } from './sections/hero.js';
import { outcomes } from './sections/outcomes.js';
import { pricingPage } from './sections/pricingPage.js';
import { showcase } from './sections/showcase.js';
import { siteFooter } from './sections/siteFooter.js';
import { siteHeader } from './sections/siteHeader.js';
import { steps } from './sections/steps.js';
import { testimonials } from './sections/testimonials.js';
import { topBar } from './sections/topBar.js';

/** The home page's sections, top to bottom. */
const landingMain = (content) => [
  hero({ copy: content.hero, photo: content.heroPhoto, demo: content.demo }),
  outcomes(content.outcomes),
  dashboardPreview(content.dashboardPreview),
  showcase(content.showcase),
  steps(content.steps),
  faq(content.faq),
  testimonials({ copy: content.testimonials, photo: content.testimonialsPhoto }),
  closingCta({ copy: content.closingCta, photo: content.ctaPhoto }),
];

/** A content page: its heading and sections, then the closing call to action. */
const contentMain = (content) => [
  contentPage(content.meta, { start: content.header.start }),
  closingCta({ copy: content.closingCta, photo: content.ctaPhoto }),
];

/** The pricing page, then the closing call to action. */
const pricingMain = (content) => [
  pricingPage(content.meta, content.pricing),
  closingCta({ copy: content.closingCta, photo: content.ctaPhoto }),
];

const MAIN = { landing: landingMain, content: contentMain, pricing: pricingMain };

/**
 * A public page's <body> content: the shared top bar, header and footer around the page's
 * template. Each section receives its content as props (see content.js).
 * @param {ReturnType<typeof import('./content.js').pageContent>} content
 * @param {{ year?: number }} [options]
 */
export const renderPage = (content, { year = new Date().getFullYear() } = {}) => [
  topBar(content.topBar),
  siteHeader(content.header),
  '<main id="main">',
  ...MAIN[content.page.template](content),
  '</main>',
  siteFooter({ name: content.header.name, year, footer: content.footer }),
].join('\n');
