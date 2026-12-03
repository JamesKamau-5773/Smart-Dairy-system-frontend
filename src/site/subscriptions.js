/**
 * What the public pages say about subscriptions, worked out from SUBSCRIPTIONS_LIVE and PRICING
 * in config.js: whether they are live, and the figures the pricing page and FAQ show.
 */
import { PRICING, SUBSCRIPTIONS_LIVE } from './config.js';

// "About KES 50 a day" divides the monthly price by a 30-day month.
const DAYS_PER_MONTH = 30;

/** Whether subscriptions are live: the option when a test passes one, otherwise the config. */
export const subscriptionsLive = (option) => option ?? SUBSCRIPTIONS_LIVE;

/** A KES amount with thousands separators: 15000 -> "15,000". */
export const formatKes = (amount) => new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(amount);

/** A tier with the figures the pricing page shows: the price per day and the months a year saves. */
export const tierFigures = (tier) => ({
  ...tier,
  perDay: Math.round(tier.monthly / DAYS_PER_MONTH),
  monthsFree: Math.round((tier.monthly * 12 - tier.yearly) / tier.monthly),
});

/** Today in Kenya as YYYY-MM-DD, the farm day the backend uses. */
export const farmToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(now);

/** Whether the founding offer is open on `today` (YYYY-MM-DD): an end date is set and not past. */
export const foundingOfferOpen = (founding = PRICING.founding, today = farmToday()) => Boolean(founding.endsOn) && today <= founding.endsOn;

/**
 * The free trial a new farm is offered on `today`: the founding offer's days while it is open,
 * otherwise the standard trial. The pricing page reads it; everywhere else (the hero's price line,
 * the trial button, the FAQ) shows the standard PRICING.trialDays.
 * @returns {{ days: number, foundingOpen: boolean }}
 */
export const activeTrial = (prices = PRICING, today = farmToday()) => {
  const foundingOpen = foundingOfferOpen(prices.founding, today);
  return { days: foundingOpen ? prices.founding.freeDays : prices.trialDays, foundingOpen };
};

/** The primary call to action's label in a language's site copy. */
export const ctaLabel = (siteCopy, live) => (subscriptionsLive(live) ? siteCopy.cta.trial(PRICING.trialDays) : siteCopy.cta.create);
