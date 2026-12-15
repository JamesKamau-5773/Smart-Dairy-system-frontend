/**
 * English text shared by every public page: top bar, header, footer, closing call to action and
 * photo descriptions. Same keys as site.sw.js. Page-specific text is in landing.en.js and pages.en.js.
 */
export const siteCopy = {
  // One sentence on what Maziwa Smart is: the JSON-LD product description and the llms.txt summary.
  summary: 'Dairy farm management software for Kenyan farmers: milk records, herd and breeding, feed, buyers, finances and staff, with offline support.',
  skipLink: 'Skip to content',
  topBar: {
    tagline: 'Smart records for Kenyan dairy farms',
  },
  contact: {
    phone: 'Call us',
    whatsapp: 'WhatsApp',
    email: 'Email',
  },
  nav: {
    label: 'Main',
    features: 'Features',
    stories: 'Farmers',
    pricing: 'Pricing',
    faq: 'FAQ',
  },
  // The primary call to action (header, hero, closing section, footer), by SUBSCRIPTIONS_LIVE.
  cta: {
    create: 'Create your farm',
    trial: (days) => `Start your ${days}-day free trial`,
  },
  header: {
    homeLabel: (name) => `${name} home`,
    login: 'Log in',
    menu: 'Menu',
  },
  demo: 'Launch live demo',
  closingCta: {
    title: 'Know your farm is okay, even when you’re not there.',
    intro: 'A notebook can’t tell you which cow is costing you money. Record tomorrow morning’s milking on Maziwa Smart and run your farm on records, not memory.',
    chat: 'Chat on WhatsApp',
  },
  footer: {
    blurb: 'Dairy farm management software for Kenya. Milk, herd, feed and money in one place, on any device.',
    tags: ['Works offline', 'Phone, tablet, computer'],
    product: {
      title: 'Product',
      features: 'Features',
      dashboard: 'Dashboard',
      stories: 'Farmer stories',
      faq: 'FAQ',
    },
    getStarted: {
      title: 'Get started',
      login: 'Log in',
    },
    rights: 'All rights reserved.',
    legal: {
      privacy: 'Privacy',
      terms: 'Terms',
    },
  },
  photos: {
    hero: 'A black and white dairy calf standing on straw in a farm shed',
    testimonials: 'Dairy cows looking out through the feed rail of a farm shed',
    cta: 'Dairy cows feeding side by side at a trough',
  },
  ogImageAlt: 'Maziwa Smart dairy farm management software',
  // llms.txt: the short notes after its "Optional" links (sign up, log in, demo).
  llms: {
    register: 'Create a farm account.',
    login: 'Sign in to an existing farm.',
    demo: 'Look around a demo farm without creating an account.',
  },
};
