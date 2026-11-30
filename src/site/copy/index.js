import { landingCopy as landingEn } from './landing.en.js';
import { landingCopy as landingSw } from './landing.sw.js';
import { pagesCopy as pagesEn } from './pages.en.js';
import { pagesCopy as pagesSw } from './pages.sw.js';
import { siteCopy as siteEn } from './site.en.js';
import { siteCopy as siteSw } from './site.sw.js';

/** Every public-page text file, by language. Each language has the same keys (tested). */
export const COPY = Object.freeze({
  en: { site: siteEn, landing: landingEn, pages: pagesEn },
  sw: { site: siteSw, landing: landingSw, pages: pagesSw },
});

/** The text for one language. */
export const copyFor = (locale) => COPY[locale];
