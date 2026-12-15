import { LOCALES, SITE, sameAsUrls } from './config.js';
import { pageUrl } from './pages.js';

const ORGANIZATION_ID = `${SITE.url}/#organization`;

const organization = () => ({
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: SITE.name,
  alternateName: SITE.alternateNames,
  legalName: SITE.legalName,
  url: `${SITE.url}/`,
  logo: SITE.logo,
  ...(SITE.email && { email: SITE.email }),
  telephone: SITE.phone,
  address: {
    '@type': 'PostalAddress',
    addressLocality: SITE.address.locality,
    addressRegion: SITE.address.region,
    addressCountry: SITE.address.country,
  },
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    telephone: SITE.phone,
    ...(SITE.email && { email: SITE.email }),
    areaServed: 'KE',
    availableLanguage: ['English', 'Swahili'],
  },
  ...(sameAsUrls().length > 0 && { sameAs: sameAsUrls() }),
});

const website = (lang) => ({
  '@type': 'WebSite',
  '@id': `${SITE.url}/#website`,
  url: `${SITE.url}/`,
  name: SITE.name,
  alternateName: SITE.alternateNames,
  inLanguage: lang,
  publisher: { '@id': ORGANIZATION_ID },
});

// The app itself is bilingual, whichever language the page is in.
const softwareApplication = (content) => {
  return {
    '@type': 'SoftwareApplication',
    '@id': `${SITE.url}/#software`,
    name: SITE.name,
    url: `${SITE.url}/`,
    image: SITE.ogImage,
    description: content.site.summary,
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'Dairy farm management',
    operatingSystem: 'Web, Android',
    inLanguage: Object.values(LOCALES).map((locale) => locale.htmlLang),
    areaServed: { '@type': 'Country', name: 'Kenya' },
    publisher: { '@id': ORGANIZATION_ID },
  };
};

// The pricing page's tiers as offers: the monthly price of each, in KES.
const offers = (content) => content.pricing.tiers.map((tier) => ({
  '@type': 'Offer',
  name: tier.offer.name,
  price: tier.offer.price,
  priceCurrency: 'KES',
  url: pageUrl(content.page, content.locale),
}));

// Every page but the home page: home, then this page, named as the header's logo link and the
// page's own navigation label name them.
const breadcrumbs = (content) => ({
  '@type': 'BreadcrumbList',
  '@id': `${pageUrl(content.page, content.locale)}#breadcrumbs`,
  itemListElement: [
    { name: SITE.name, item: `${SITE.url}${content.header.home}` },
    { name: content.meta.navLabel, item: pageUrl(content.page, content.locale) },
  ].map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })),
});

// A feature page describes one part of the app, so it names the app and that feature.
const isFeaturePage = (content) => content.page.path.startsWith('/features/');
const featuredApplication = (content) => ({ ...softwareApplication(content), featureList: content.meta.navLabel });

const faqPage = (content) => ({
  '@type': 'FAQPage',
  '@id': `${pageUrl(content.page, content.locale)}#faq`,
  inLanguage: content.lang,
  mainEntity: content.faq.items.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
});

/**
 * schema.org structured data for a page, built only from its content so search results match
 * the visible page. Every page: Organization and WebSite. The home page (the only page with
 * the product description and FAQ) adds SoftwareApplication and FAQPage; every other page adds
 * a BreadcrumbList, each feature page also SoftwareApplication with its feature listed, and the
 * pricing page SoftwareApplication with its tiers as offers. No ratings or reviews are claimed.
 * @param {ReturnType<typeof import('./content.js').pageContent>} content
 */
export const buildJsonLd = (content) => ({
  '@context': 'https://schema.org',
  '@graph': [
    organization(),
    website(content.lang),
    ...(content.page.template === 'landing' ? [softwareApplication(content), faqPage(content)] : [breadcrumbs(content)]),
    ...(content.page.template === 'pricing' ? [{ ...softwareApplication(content), offers: offers(content) }] : []),
    ...(isFeaturePage(content) ? [featuredApplication(content)] : []),
  ],
});

/** JSON for a <script> block. `<` is escaped so the data cannot close the tag. */
export const jsonLdScript = (content) => `<script type="application/ld+json">\n${JSON.stringify(buildJsonLd(content), null, 2).replace(/</g, '\\u003c')}\n    </script>`;
