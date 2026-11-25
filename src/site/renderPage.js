import { closingCta } from './sections/closingCta.js';
import { contentPage } from './sections/contentPage.js';
import { dashboardPreview } from './sections/dashboardPreview.js';
import { faq } from './sections/faq.js';
import { hero } from './sections/hero.js';
import { moreFeatures } from './sections/moreFeatures.js';
import { pricing } from './sections/pricing.js';
import { problems } from './sections/problems.js';
import { showcase } from './sections/showcase.js';
import { siteFooter } from './sections/siteFooter.js';
import { siteHeader } from './sections/siteHeader.js';
import { steps } from './sections/steps.js';
import { testimonials } from './sections/testimonials.js';
import { topBar } from './sections/topBar.js';

/** The home page's sections, top to bottom. */
const landingMain = (content) => [
  hero({ copy: content.hero, photo: content.heroPhoto, demo: content.demo }),
  dashboardPreview(content.dashboardPreview),
  problems(content.problems),
  showcase(content.showcase),
  moreFeatures(content.moreFeatures),
  steps(content.steps),
  faq(content.faq),
  testimonials({ copy: content.testimonials, photo: content.testimonialsPhoto }),
  pricing({ copy: content.pricing, plans: content.plans }),
  closingCta({ copy: content.closingCta, photo: content.ctaPhoto }),
];

/** A content page: its heading and sections, then the closing call to action. */
const contentMain = (content) => [
  contentPage(content.meta),
  closingCta({ copy: content.closingCta, photo: content.ctaPhoto }),
];

const MAIN = { landing: landingMain, content: contentMain };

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
