import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PRICING, SUBSCRIPTIONS_LIVE } from '../config.js';
import { pageContent } from '../content.js';
import { llmsTxt, robotsTxt, sitemapXml } from '../crawlerFiles.js';
import { buildJsonLd } from '../jsonLd.js';
import { PAGES, allVersions, sitePages } from '../pages.js';
import { renderDocument } from '../renderDocument.js';
import { activeTrial, ctaLabel, farmToday, formatKes, foundingOfferOpen, subscriptionsLive, tierFigures } from '../subscriptions.js';
import { siteCopy as siteEn } from '../copy/site.en.js';
import { siteCopy as siteSw } from '../copy/site.sw.js';

const root = path.resolve(import.meta.dirname, '../../..');
const template = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const home = PAGES.find((page) => page.id === 'home');
const render = (live, locale = 'en') => renderDocument(template, pageContent(home, locale, { subscriptionsLive: live }), { year: 2026 });
const region = (html, from, to) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)));

describe('launch flag', () => {
  it('is off until subscriptions launch', () => {
    expect(SUBSCRIPTIONS_LIVE).toBe(false);
    expect(subscriptionsLive()).toBe(false);
    expect(subscriptionsLive(true)).toBe(true);
  });

  it('labels the call to action by the flag, in both languages', () => {
    expect(ctaLabel(siteEn, false)).toBe('Create your farm');
    expect(ctaLabel(siteEn, true)).toBe('Start your 30-day free trial');
    expect(ctaLabel(siteSw, false)).toBe('Fungua shamba lako');
    expect(ctaLabel(siteSw, true)).toContain(String(PRICING.trialDays));
  });

  it.each([[false, 'Create your farm'], [true, 'Start your 30-day free trial']])('live=%s: the header, closing section and footer offer "%s"', (live, label) => {
    const html = render(live);
    for (const [from, to] of [['<header', '</header>'], ['id="cta-title"', '</section>'], ['<footer', '</footer>']]) {
      expect(region(html, from, to), from).toContain(`href="/register" class="`);
      expect(region(html, from, to), from).toContain(`>${label}</a>`);
    }
    expect(llmsTxt({ subscriptionsLive: live })).toContain(`[${label}](https://www.maziwasmart.co.ke/register)`);
  });
});

describe('prices', () => {
  it('match the backend price table (backend app/services/subscription_prices.py)', () => {
    expect(PRICING.tiers.map(({ minCows, maxCows, monthly, yearly }) => [minCows, maxCows, monthly, yearly])).toEqual([
      [1, 10, 1500, 15000],
      [11, 30, 2500, 25000],
      [31, null, 4000, 40000],
    ]);
    expect(PRICING.trialDays).toBe(30);
    expect(PRICING.founding).toMatchObject({ farmCap: 100, joinWithinDays: 60, freeDays: 60, priceLockMonths: 12 });
  });

  it('works out the price per day and the months a yearly payment saves', () => {
    expect(PRICING.tiers.map(tierFigures).map(({ perDay, monthsFree }) => [perDay, monthsFree])).toEqual([[50, 2], [83, 2], [133, 2]]);
  });

  it('formats KES amounts with thousands separators', () => {
    expect([1500, 15000, 40000].map(formatKes)).toEqual(['1,500', '15,000', '40,000']);
  });
});

describe('founding offer', () => {
  it('is open on the days up to its end date, and closed without one', () => {
    const founding = { ...PRICING.founding, endsOn: '2027-03-01' };
    expect(foundingOfferOpen(founding, '2027-02-28')).toBe(true);
    expect(foundingOfferOpen(founding, '2027-03-01')).toBe(true);
    expect(foundingOfferOpen(founding, '2027-03-02')).toBe(false);
    expect(foundingOfferOpen({ ...founding, endsOn: '' }, '2027-02-28')).toBe(false);
  });

  it('sets the active trial: its days while open, the standard trial otherwise', () => {
    const prices = { ...PRICING, founding: { ...PRICING.founding, endsOn: '2027-01-31' } };
    expect(activeTrial(prices, '2027-01-31')).toEqual({ days: 60, foundingOpen: true });
    expect(activeTrial(prices, '2027-02-01')).toEqual({ days: 30, foundingOpen: false });
    expect(activeTrial(PRICING, '2027-01-31')).toEqual({ days: 30, foundingOpen: false });
  });

  it('counts days in Kenya time', () => {
    expect(farmToday(new Date('2026-11-30T21:30:00Z'))).toBe('2026-12-01');
    expect(farmToday(new Date('2026-11-30T20:59:00Z'))).toBe('2026-11-30');
  });
});

describe('home page by the flag', () => {
  it('shows the price line under the hero buttons only while live', () => {
    const off = render(false);
    const on = render(true);
    expect(off).not.toContain('Plans from KES');
    expect(on).toContain('>Plans from KES 1,500/month. Try it free for 30 days, full access.</p>');
    expect(off).toContain('>Trusted by commercial dairy farms across Nakuru and Kiambu.</p>');
  });

  it('closes on the same headline and line with the flag on or off', () => {
    const closing = (live) => {
      const { title, intro } = pageContent(home, 'en', { subscriptionsLive: live }).closingCta;
      return { title, intro };
    };
    expect(closing(true)).toEqual(closing(false));
    expect(closing(true)).toEqual({ title: siteEn.closingCta.title, intro: siteEn.closingCta.intro });
    for (const html of [render(false), render(true)]) {
      const section = region(html, 'id="cta-title"', '</section>');
      expect(section).toContain('>Know your farm is okay, even when you’re not there.</h2>');
      expect(section).toContain('>A notebook can’t tell you which cow is costing you money. Record tomorrow morning’s milking on Maziwa Smart and run your farm on records, not memory.</p>');
    }
  });
});

describe('pricing page', () => {
  const pricing = (live) => sitePages({ subscriptionsLive: live }).find((page) => page.id === 'pricing');
  const renderPricing = (live, options = {}) => renderDocument(template, pageContent(pricing(live), 'en', {
    subscriptionsLive: live, pages: sitePages({ subscriptionsLive: live }), ...options,
  }), { year: 2026 });
  const homeWith = (live) => renderDocument(template, pageContent(home, 'en', { subscriptionsLive: live, pages: sitePages({ subscriptionsLive: live }) }), { year: 2026 });

  it('is a draft while subscriptions are not live: noindex, and out of navigation, the sitemap, llms.txt and robots.txt', () => {
    const pages = sitePages({ subscriptionsLive: false });
    expect(pricing(false).status).toBe('draft');
    expect(renderPricing(false)).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(homeWith(false)).not.toContain('href="/pricing"');
    expect(sitemapXml({ pages })).not.toContain('/pricing');
    expect(llmsTxt({ pages, subscriptionsLive: false })).not.toContain('/pricing');
    expect(robotsTxt({ pages }).split('# Link previews')[0]).not.toContain('Allow: /pricing');
  });

  it('goes live with subscriptions: indexable, in the header, footer, sitemap and llms.txt', () => {
    const pages = sitePages({ subscriptionsLive: true });
    expect(pricing(true).status).toBe('published');
    expect(renderPricing(true)).toContain('<meta name="robots" content="index, follow, max-image-preview:large" />');
    const html = homeWith(true);
    expect(region(html, '<header', '</header>')).toContain('<a href="/pricing"');
    expect(region(html, '<footer', '</footer>')).toContain('<a href="/pricing"');
    expect(sitemapXml({ pages })).toContain('<loc>https://www.maziwasmart.co.ke/pricing</loc>');
    expect(llmsTxt({ pages, subscriptionsLive: true })).toContain('(https://www.maziwasmart.co.ke/pricing)');
  });

  it('shows every tier with its prices from PRICING, and the terms', () => {
    const html = renderPricing(true);
    const tier = (id) => region(html, `data-tier="${id}"`, '</li>');
    expect(tier('small')).toContain('>Small herd</h2>');
    expect(tier('small')).toContain('>1–10 animals</p>');
    expect(tier('small')).toContain('>KES 1,500 a month</p>');
    expect(tier('small')).toContain('>or KES 15,000 a year (2 months free)</p>');
    expect(tier('small')).toContain('>about KES 50 a day</p>');
    expect(tier('growing')).toContain('>11–30 animals</p>');
    expect(tier('growing')).toContain('>about KES 83 a day</p>');
    expect(tier('large')).toContain('>31+ animals</p>');
    expect(html).toContain('we count the active animals on your herd register, calves included, when payment is due.');
    expect(html).not.toMatch(/\d cows</);
    expect(tier('large')).toContain('>or KES 40,000 a year (2 months free)</p>');
    expect(tier('large')).toContain('>about KES 133 a day</p>');
    expect(html).toContain('Start with 30 days free. No card or M-Pesa needed. If you don’t renew, your farm becomes read-only: nothing is deleted, and paying unlocks it straight away.');
    expect(html).toContain('>Start your 30-day free trial</a>');
  });

  it('shows the founding offer only up to its end date, and not without one', () => {
    const prices = { ...PRICING, founding: { ...PRICING.founding, endsOn: '2027-01-31' } };
    const offer = '>One of the first 100 farms to join in the first 60 days? Get 60 days free, with your price locked for 12 months.</p>';
    expect(renderPricing(true, { prices, today: '2027-01-31' })).toContain('>Founding farmers</h2>');
    expect(renderPricing(true, { prices, today: '2027-01-31' })).toContain(offer);
    expect(renderPricing(true, { prices, today: '2027-02-01' })).not.toContain('Founding farmers');
    expect(renderPricing(true)).not.toContain('Founding farmers');
  });

  it('keeps the hero on the standard trial days, with the founding offer open or closed', () => {
    const prices = { ...PRICING, founding: { ...PRICING.founding, endsOn: '2027-01-31' } };
    const heroDays = (today) => Number(renderDocument(template, pageContent(home, 'en', { subscriptionsLive: true, prices, today }), { year: 2026 })
      .match(/Try it free for (\d+) days, full access\./)[1]);
    expect(renderPricing(true, { prices, today: '2027-01-31' })).toContain('Get 60 days free');
    expect(heroDays('2027-01-31')).toBe(PRICING.trialDays);
    expect(heroDays('2027-02-01')).toBe(PRICING.trialDays);
  });

  it('takes the trial days in the button, the FAQ answer and the terms from PRICING', () => {
    const days = PRICING.trialDays;
    expect(homeWith(true)).toContain(`>Start your ${days}-day free trial</a>`);
    expect(homeWith(true)).toContain(`No. You get ${days} days free, with no card or M-Pesa needed.`);
    expect(renderPricing(true)).toContain(`Start with ${days} days free. No card or M-Pesa needed.`);
    // Not typed into the copy: other trial days flow through to the FAQ answer and the terms.
    const prices = { ...PRICING, trialDays: 21 };
    expect(renderDocument(template, pageContent(home, 'en', { subscriptionsLive: true, prices }), { year: 2026 })).toContain('No. You get 21 days free,');
    expect(renderPricing(true, { prices })).toContain('Start with 21 days free.');
    expect(siteEn.cta.trial(21)).toBe('Start your 21-day free trial');
  });

  it('lists the tiers as KES offers in its JSON-LD', () => {
    const node = buildJsonLd(pageContent(pricing(true), 'en', { subscriptionsLive: true }))['@graph'].find((item) => item['@type'] === 'SoftwareApplication');
    expect(node.offers).toEqual([
      ['Small herd', 1500], ['Growing herd', 2500], ['Large herd', 4000],
    ].map(([name, price]) => ({ '@type': 'Offer', name, price, priceCurrency: 'KES', url: 'https://www.maziwasmart.co.ke/pricing' })));
  });
});

describe('FAQ by the flag', () => {
  const COST = ['How much does it cost?', 'Do I need to pay to start?', 'What happens if I don’t renew?', 'How do I pay?'];
  const questions = (live) => pageContent(home, 'en', { subscriptionsLive: live }).faq.items.map((item) => item.q);
  const jsonLdFaq = (live, locale = 'en') => buildJsonLd(pageContent(home, locale, { subscriptionsLive: live }))['@graph'].find((node) => node['@type'] === 'FAQPage');

  it('leaves the cost and payment answers out while not live', () => {
    expect(questions(false)).toEqual([
      'Does it work without network?', 'Is it in Kiswahili?', 'Can my workers use it?', 'Is my farm’s data private?',
      'Can I use these records to apply for a bank or SACCO loan?', 'What is Maziwa Smart?', 'Can I try it before I sign up?', 'Do I need a computer?', 'Can I give buyers a receipt?',
    ]);
    expect(jsonLdFaq(false).mainEntity.map((item) => item.name)).toEqual(questions(false));
    expect(llmsTxt({ subscriptionsLive: false })).toContain('9 questions and answers');
  });

  it('adds them after the first four once live, with prices from PRICING, in the page and its JSON-LD', () => {
    expect(questions(true).slice(4, 8)).toEqual(COST);
    expect(questions(true)).toHaveLength(13);
    const answers = Object.fromEntries(pageContent(home, 'en', { subscriptionsLive: true }).faq.items.map((item) => [item.q, item.a]));
    expect(answers['How much does it cost?']).toBe('It depends on your herd: KES 1,500, 2,500 or 4,000 a month for small, growing and large herds. Every feature is included.');
    expect(answers['Do I need to pay to start?']).toBe('No. You get 30 days free, with no card or M-Pesa needed.');
    expect(answers['How do I pay?']).toBe('With M-Pesa.');
    for (const locale of ['en', 'sw']) {
      const shown = pageContent(home, locale, { subscriptionsLive: true }).faq.items;
      expect(jsonLdFaq(true, locale).mainEntity.map((item) => [item.name, item.acceptedAnswer.text])).toEqual(shown.map(({ q, a }) => [q, a]));
    }
    expect(llmsTxt({ subscriptionsLive: true })).toContain('13 questions and answers');
  });
});

describe('no trial or price wording while not live', () => {
  // The dashboard drawing's sample figures (KES 2,160, profit per litre) are not prices, and
  // "bei" alone is also a buyer's milk price in the feature tabs, so Kiswahili is checked by
  // "bure" (free) and "kwa mwezi" (a month).
  const withoutDrawing = (html) => (html.includes('id="product"') ? html.slice(0, html.indexOf('id="product"')) + html.slice(html.indexOf('id="app"')) : html);
  const WORDING = /\btrial\b|\bfree\b|\bprices?\b|\bpricing\b|\bKES\b|\bKSh\b|M-Pesa|a month\b|\bbure\b|kwa mwezi/i;

  it.each(allVersions().filter(({ page }) => page.id !== 'pricing').map(({ page, locale }) => [page.id, locale]))('%s (%s)', (id, locale) => {
    const page = PAGES.find((item) => item.id === id);
    const html = withoutDrawing(renderDocument(template, pageContent(page, locale, { subscriptionsLive: false }), { year: 2026 }));
    expect(html.match(WORDING)?.[0] ?? null).toBeNull();
  });

  it('nor in llms.txt', () => {
    expect(llmsTxt({ subscriptionsLive: false }).match(WORDING)?.[0] ?? null).toBeNull();
  });

  it('but the same pages offer the trial once live', () => {
    expect(render(true)).toMatch(WORDING);
  });
});
