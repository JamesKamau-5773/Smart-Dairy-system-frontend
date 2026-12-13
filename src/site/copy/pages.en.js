/**
 * English title, description and text for every public page, keyed by the page ids in
 * src/site/pages.js. Same keys as pages.sw.js.
 *
 * - `title` (about 60 characters or less) and `description` (about 155) are unique per page.
 * - `ogDescription` is optional; Open Graph and Twitter use `description` without it.
 * - Content pages: `navLabel` names the page in the footer once it is published; `h1` and `lead`
 *   open the page, then `points` (title and sentence each, as cards) or `sections` (a heading
 *   and one paragraph per `body` entry). Empty `lead` and `body` render nothing, so a draft
 *   shows its outline only.
 */
export const pagesCopy = {
  home: {
    title: 'Maziwa Smart: Dairy Farm Management Software for Kenyan Farmers',
    description: 'Record milk per cow, track heat and calving, plan feed, manage buyers and know your cost per litre. Dairy farm software built for Kenyan farmers. Works offline.',
    ogDescription: 'Milk records, breeding, feed, buyers and money for your dairy farm, on your phone or computer. Works offline.',
  },

  // Outcome pages: `h1` the headline, `lead` the promise, `points` the three proof points.
  milkRecords: {
    title: 'Milk records per cow | Maziwa Smart',
    description: 'Record milk per cow and per session, and see which cows earn and which cost you. Works offline, in English and Kiswahili.',
    navLabel: 'Milk records',
    h1: 'Know which cows pay you, and which ones cost you.',
    lead: 'A cow that looks fine can quietly give you less milk every week. When every milking is recorded, you stop guessing and start deciding: who to keep, who to feed better, who to sell.',
    points: [
      { title: 'Every cow, every milking.', text: 'Morning, midday and evening litres per cow, with the day’s total.' },
      { title: 'Today against her normal.', text: 'Each cow’s milk is compared with her own last 7 days, so a change stands out.' },
      { title: 'Records that hold up.', text: 'Records can be verified, and each one shows who entered it, and who milked when you pick the milker.' },
    ],
  },

  milkDropAlerts: {
    title: 'Milk drop alerts | Maziwa Smart',
    description: 'Spot a sudden fall in a cow’s milk the day it happens, with her treatments and vet visits beside it, and act before a small problem becomes a lost lactation.',
    navLabel: 'Milk drop alerts',
    h1: 'Catch a sick cow before the milk drops for good.',
    lead: 'A sharp fall in milk is often the first sign that something is wrong. Maziwa Smart flags it the day it happens, while there’s still time to act.',
    points: [
      { title: 'Drops flagged for you.', text: 'When a cow gives much less than her recent average, the record is marked.' },
      { title: 'Her full history in one place.', text: 'Treatments and vet visits sit beside her milk records.' },
      { title: 'Decide with the facts.', text: 'Show the vet exactly when the drop started.' },
    ],
  },

  milkSafety: {
    title: 'Milk safety and withdrawal | Maziwa Smart',
    description: 'Keep milk from cows on hold out of sale until the owner, a farm admin or the vet releases it, and record milk tests to protect your buyers and your name.',
    navLabel: 'Milk safety',
    h1: 'Never sell milk that should be held back.',
    lead: 'One can of milk from a treated cow can cost you a buyer. Maziwa Smart keeps milk from a cow on hold apart until it’s released, so a busy morning never becomes a costly mistake.',
    points: [
      { title: 'Held milk stays locked.', text: 'Milk from a cow on hold is kept apart from milk for sale.' },
      { title: 'Only the right people release it.', text: 'Only the owner, a farm admin or the vet can release a cow’s milk.' },
      { title: 'Tests on record.', text: 'Milk tests are recorded against the cow, so you can show your buyers.' },
    ],
  },

  milkSales: {
    title: 'Milk sales and buyer balances | Maziwa Smart',
    description: 'Track milk sold to each buyer, payments matched to their sales and what is still owed, with statements you can share instead of arguing over figures.',
    navLabel: 'Milk sales',
    h1: 'Every litre counted. Every shilling accounted for.',
    lead: 'Small amounts owed by many buyers add up to real money. Maziwa Smart keeps every buyer’s balance current, so you know who to follow up and how much to ask for.',
    points: [
      { title: 'Balances always current.', text: 'Each buyer’s sales, payments and what they still owe.' },
      { title: 'Payments matched to sales.', text: 'Cash you record is applied to that buyer’s sales.' },
      { title: 'Statements to share.', text: 'Send a buyer their statement instead of arguing over figures.' },
    ],
  },

  breedingRecords: {
    title: 'Dairy breeding records | Maziwa Smart',
    description: 'Record heat, service, pregnancy checks and calving per cow, and see her next heat window, pregnancy check date and expected calving date.',
    navLabel: 'Breeding records',
    h1: 'Never miss a heat, a pregnancy check or a calving.',
    lead: 'Every missed heat is weeks without a calf and without milk. With each cow’s breeding history in one place, you know where she is in her cycle and what comes next.',
    points: [
      { title: 'The whole cycle per cow.', text: 'Heat seen, service or AI, pregnancy check and calving.' },
      { title: 'Calves linked to their mothers.', text: 'A calf’s record starts with its dam, so the line stays clear.' },
      { title: 'History that follows the cow.', text: 'Breeding, treatments and milk together, for better decisions on who to keep.' },
    ],
  },

  farmWorkers: {
    title: 'Farm workers and records | Maziwa Smart',
    description: 'See who milked, who recorded and what each worker can open, and keep records saved without network, so the farm runs properly when you’re away.',
    navLabel: 'Farm workers',
    h1: 'Your farm runs right, even when you’re away.',
    lead: 'You can’t stand in the shed for every milking. Maziwa Smart shows you what happened and who did it, wherever you are.',
    points: [
      { title: 'Who did what.', text: 'Every milk record shows who entered it, and who milked when you pick the milker.' },
      { title: 'Each worker sees only their part.', text: 'Give milkers, managers and the vet access to just the pages they need.' },
      { title: 'Works where the network doesn’t.', text: 'Records saved without network sync when the phone connects again.' },
    ],
  },

  // Drafts: an outline until their text is written.
  feedPlanning: {
    title: 'Dairy Feed Planning and Rations | Maziwa Smart',
    description: 'Set a daily milk target for every cow and plan kilograms of feed per head for lactating cows, dry cows, calves and heifers.',
    navLabel: 'Feed planning',
    h1: 'Feed every cow the right amount',
    lead: '',
    sections: [
      { heading: 'Feeding groups', body: [] },
      { heading: 'Milk targets per cow', body: [] },
      { heading: 'Rations and feed stock', body: [] },
      { heading: 'Feed cost per litre', body: [] },
    ],
  },

  worksOffline: {
    title: 'A Dairy Farm App That Works Offline | Maziwa Smart',
    description: 'No network in the shed? Keep recording milk and daily work. Maziwa Smart saves entries on your phone and sends them when you reconnect.',
    navLabel: 'Works offline',
    h1: 'Keeps working without network',
    lead: '',
    sections: [
      { heading: 'Record without network', body: [] },
      { heading: 'What happens when you reconnect', body: [] },
      { heading: 'Install it on your phone', body: [] },
    ],
  },

  about: {
    title: 'About Maziwa Smart | Dairy Farm Software for Kenya',
    description: 'Maziwa Smart is dairy farm management software made for Kenyan farmers: milk, herd, breeding, feed, buyers and money in one place.',
    navLabel: 'About us',
    h1: 'About Maziwa Smart',
    lead: '',
    sections: [
      { heading: 'Why we built it', body: [] },
      { heading: 'Who it is for', body: [] },
      { heading: 'Contact us', body: [] },
    ],
  },

  // A draft until SUBSCRIPTIONS_LIVE is true. Amounts and day counts come from PRICING
  // (src/site/config.js): the functions receive them, already formatted.
  pricing: {
    title: 'Pricing for every herd size | Maziwa Smart',
    description: 'One price for your herd, with every feature included. Your price depends only on how many animals are on your herd register.',
    navLabel: 'Pricing',
    h1: 'One price for your herd. Everything included.',
    lead: 'Your price depends only on how many animals are on your herd register (calves included). Every farm gets every feature. You never pick a plan: we count the active animals on your herd register, calves included, when payment is due.',
    tiers: { small: 'Small herd', growing: 'Growing herd', large: 'Large herd' },
    animals: (min, max) => (max == null ? `${min}+ animals` : `${min}–${max} animals`),
    monthly: (kes) => `KES ${kes} a month`,
    yearly: (kes, months) => `or KES ${kes} a year (${months} months free)`,
    perDay: (kes) => `about KES ${kes} a day`,
    terms: (trialDays) => `Start with ${trialDays} days free. No card or M-Pesa needed. If you don’t renew, your farm becomes read-only: nothing is deleted, and paying unlocks it straight away.`,
    founding: {
      title: 'Founding farmers',
      text: ({ farmCap, joinWithinDays, freeDays, priceLockMonths }) => `One of the first ${farmCap} farms to join in the first ${joinWithinDays} days? Get ${freeDays} days free, with your price locked for ${priceLockMonths} months.`,
    },
  },
};
