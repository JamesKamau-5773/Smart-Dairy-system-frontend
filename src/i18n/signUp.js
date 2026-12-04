// The app's call to create a farm, in each language. One rule for the site and the app: the
// public site's own wording and its one switch (SUBSCRIPTIONS_LIVE in site/config.js), so
// "Create your farm" until subscriptions are live, then "Start your 30-day free trial"
// (PRICING.trialDays). The copy files build their sentences from this.
import { ctaLabel } from '../site/subscriptions.js';
import { siteCopy as siteEn } from '../site/copy/site.en.js';
import { siteCopy as siteSw } from '../site/copy/site.sw.js';

const lowerFirst = (text) => text.charAt(0).toLocaleLowerCase() + text.slice(1);

const phrase = (site, live) => {
  const label = ctaLabel(site, live);
  return Object.freeze({ label, inSentence: lowerFirst(label) });
};

/**
 * The call to create a farm in English and Kiswahili: `label` for a button or the start of a
 * sentence, `inSentence` within one. `live` overrides SUBSCRIPTIONS_LIVE, for tests.
 */
export const signUpPhrases = (live) => Object.freeze({ en: phrase(siteEn, live), sw: phrase(siteSw, live) });

/** The call to create a farm as SUBSCRIPTIONS_LIVE says now. */
export const SIGN_UP = signUpPhrases();
