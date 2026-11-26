/**
 * English title, description and text for every public page, keyed by the page ids in
 * src/site/pages.js. Same keys as pages.sw.js.
 *
 * - `title` (about 60 characters or less) and `description` (about 155) are unique per page.
 * - `ogDescription` is optional; Open Graph and Twitter use `description` without it.
 * - Content pages: `navLabel` names the page in the footer once it is published; `h1`, `lead`
 *   and `sections` are the page. A section renders its heading and one paragraph per `body`
 *   entry. Empty `lead` and `body` render nothing, so a draft shows its outline only.
 */
export const pagesCopy = {
  home: {
    title: 'Maziwa Smart: Dairy Farm Management Software for Kenyan Farmers',
    description: 'Record milk per cow, track heat and calving, plan feed, manage buyers and know your cost per litre. Dairy farm software built for Kenyan farmers. Works offline.',
    ogDescription: 'Milk records, breeding, feed, buyers and money for your dairy farm, on your phone or computer. Works offline.',
  },

  milkRecords: {
    title: 'Milk Records App for Dairy Farms in Kenya | Maziwa Smart',
    description: 'Record milk per cow at every milking, see daily totals and trends, and spot a drop in yield early. On any phone, even without network.',
    navLabel: 'Milk records',
    h1: 'Milk records for every cow',
    lead: '',
    sections: [
      { heading: 'Record each milking', body: [] },
      { heading: 'Daily totals and trends', body: [] },
      { heading: 'Spot a drop early', body: [] },
      { heading: 'Who can record milk', body: [] },
    ],
  },

  heatAndBreeding: {
    title: 'Heat and Breeding Records for Dairy Cows | Maziwa Smart',
    description: 'Get alerts for cows in heat, log every AI service and the bull used, and track pending vet checks and expected calving dates.',
    navLabel: 'Heat and breeding',
    h1: 'Never miss a heat',
    lead: '',
    sections: [
      { heading: 'Heat alerts and watch windows', body: [] },
      { heading: 'AI services and bulls', body: [] },
      { heading: 'Pregnancy checks', body: [] },
      { heading: 'Expected calving dates', body: [] },
    ],
  },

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

  buyerPayments: {
    title: 'Milk Buyer Payments and Statements | Maziwa Smart',
    description: 'See every buyer’s balance, keep an agreed rate per buyer, record payments with receipts and send milk statements on WhatsApp.',
    navLabel: 'Buyer payments',
    h1: 'Know who owes you',
    lead: '',
    sections: [
      { heading: 'Buyers and agreed rates', body: [] },
      { heading: 'Balances at a glance', body: [] },
      { heading: 'Payments and receipts', body: [] },
      { heading: 'Statements on WhatsApp', body: [] },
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
};
