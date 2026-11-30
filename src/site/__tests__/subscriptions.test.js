import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PRICING, SUBSCRIPTIONS_LIVE } from '../config.js';
import { pageContent } from '../content.js';
import { llmsTxt, robotsTxt, sitemapXml } from '../crawlerFiles.js';
import { buildJsonLd } from '../jsonLd.js';
import { PAGES, sitePages } from '../pages.js';
import { renderDocument } from '../renderDocument.js';
import { ctaLabel, farmToday, formatKes, foundingOfferOpen, subscriptionsLive, tierFigures } from '../subscriptions.js';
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

  it('counts days in Kenya time', () => {
    expect(farmToday(new Date('2026-11-30T21:30:00Z'))).toBe('2026-12-01');
    expect(farmToday(new Date('2026-11-30T20:59:00Z'))).toBe('2026-11-30');
  });
});

describe('home page by the flag', () => {
  it('shows the note under the hero buttons and the price line in the closing section only while live', () => {
    const off = render(false);
    const on = render(true);
    expect(off).not.toContain('No card or M-Pesa needed to start.');
    expect(on).toContain('>No card or M-Pesa needed to start. English and Kiswahili.</p>');
    expect(off).not.toContain('price of a litre');
    expect(region(on, 'id="cta-title"', '</section>')).toContain('Run your dairy like a business, from about the price of a litre of milk a day.');
  });

  it('keeps the price line off the other pages', () => {
    const milkRecords = PAGES.find((page) => page.id === 'milkRecords');
    const html = renderDocument(template, pageContent(milkRecords, 'en', { subscriptionsLive: true }), { year: 2026 });
    expect(html).not.toContain('price of a litre');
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
    expect(tier('small')).toContain('>1–10 cows</p>');
    expect(tier('small')).toContain('>KES 1,500 a month</p>');
    expect(tier('small')).toContain('>or KES 15,000 a year (2 months free)</p>');
    expect(tier('small')).toContain('>about KES 50 a day</p>');
    expect(tier('growing')).toContain('>11–30 cows</p>');
    expect(tier('growing')).toContain('>about KES 83 a day</p>');
    expect(tier('large')).toContain('>31+ cows</p>');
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

  it('lists the tiers as KES offers in its JSON-LD', () => {
    const node = buildJsonLd(pageContent(pricing(true), 'en', { subscriptionsLive: true }))['@graph'].find((item) => item['@type'] === 'SoftwareApplication');
    expect(node.offers).toEqual([
      ['Small herd', 1500], ['Growing herd', 2500], ['Large herd', 4000],
    ].map(([name, price]) => ({ '@type': 'Offer', name, price, priceCurrency: 'KES', url: 'https://www.maziwasmart.co.ke/pricing' })));
  });
});
