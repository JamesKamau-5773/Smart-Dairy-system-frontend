import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCALES, PUBLISHED_LOCALES } from '../config.js';
import { COPY } from '../copy/index.js';
import {
  LOCALE_CODES, PAGES, allVersions, alternates, findVersion, indexableVersions, isIndexable, localePath, outputFile, pageUrl,
} from '../pages.js';

const page = (id) => PAGES.find((item) => item.id === id);
const OUTCOME_PAGES = ['milkRecords', 'milkDropAlerts', 'milkSafety', 'milkSales', 'breedingRecords', 'farmWorkers'];

describe('route list', () => {
  it('has unique ids and paths, a home page, and the planned pages', () => {
    expect(new Set(PAGES.map((item) => item.id)).size).toBe(PAGES.length);
    expect(new Set(PAGES.map((item) => item.path)).size).toBe(PAGES.length);
    expect(PAGES.map((item) => item.path)).toEqual([
      '/',
      '/features/milk-records',
      '/features/milk-drop-alerts',
      '/features/milk-safety',
      '/features/milk-sales',
      '/features/breeding-records',
      '/features/farm-workers',
      '/features/feed-planning',
      '/features/works-offline',
      '/about',
      '/pricing',
    ]);
  });

  it('publishes the home page and the six outcome pages, and keeps the rest drafts until their text is written', () => {
    expect(PAGES.filter((item) => item.status === 'published').map((item) => item.id)).toEqual([
      'home', ...OUTCOME_PAGES,
    ]);
    ['feedPlanning', 'worksOffline', 'about', 'pricing'].forEach((id) => expect(page(id).status, id).toBe('draft'));
  });

  it('keeps Kiswahili out of the index until it is reviewed', () => {
    expect(PUBLISHED_LOCALES).toEqual(['en']);
  });

  it('builds addresses, URLs and file names per language', () => {
    expect(localePath(page('home'), 'en')).toBe('/');
    expect(localePath(page('home'), 'sw')).toBe('/sw');
    expect(localePath(page('milkRecords'), 'sw')).toBe('/sw/features/milk-records');
    expect(pageUrl(page('about'), 'en')).toBe('https://www.maziwasmart.co.ke/about');
    expect(outputFile(page('home'), 'en')).toBe('index.html');
    expect(outputFile(page('home'), 'sw')).toBe('sw.html');
    expect(outputFile(page('milkRecords'), 'sw')).toBe('sw/features/milk-records.html');
  });

  it('gives every page and language a distinct address', () => {
    const paths = allVersions().map(({ page: item, locale }) => localePath(item, locale));
    expect(paths).toHaveLength(PAGES.length * LOCALE_CODES.length);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('finds the page for an address, ignoring a query, hash and trailing slash', () => {
    expect(findVersion('/')).toEqual({ page: page('home'), locale: 'en' });
    expect(findVersion('/sw/')).toEqual({ page: page('home'), locale: 'sw' });
    expect(findVersion('/features/milk-records?utm_source=x#top')).toEqual({ page: page('milkRecords'), locale: 'en' });
    expect(findVersion('/dashboard')).toBeNull();
  });

  it('indexes published pages in published languages only', () => {
    expect(isIndexable(page('home'), 'en')).toBe(true);
    expect(isIndexable(page('home'), 'sw')).toBe(false);
    expect(isIndexable(page('milkRecords'), 'en')).toBe(true);
    expect(isIndexable(page('milkRecords'), 'sw')).toBe(false);
    expect(isIndexable(page('feedPlanning'), 'en')).toBe(false);
    expect(isIndexable(page('home'), 'sw', ['en', 'sw'])).toBe(true);
    expect(indexableVersions().map((version) => [version.page.id, version.locale])).toEqual(
      ['home', ...OUTCOME_PAGES].map((id) => [id, 'en']),
    );
  });

  it('lists hreflang alternates once a second language is published', () => {
    expect(alternates(page('home'))).toHaveLength(1);
    expect(alternates(page('home'), ['en', 'sw']).map((item) => item.href)).toEqual([
      'https://www.maziwasmart.co.ke/',
      'https://www.maziwasmart.co.ke/sw',
    ]);
  });
});

// Every key and list in one language must exist, with the same shape, in the other.
const shape = (value) => {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)]));
  return typeof value;
};

describe('page text', () => {
  it('has the same keys and list lengths in English and Kiswahili', () => {
    for (const file of ['site', 'landing', 'pages']) {
      expect(shape(COPY.sw[file]), file).toEqual(shape(COPY.en[file]));
    }
  });

  it('has a title, description and, for content pages, a heading for every page in every language', () => {
    for (const locale of LOCALE_CODES) {
      for (const item of PAGES) {
        const text = COPY[locale].pages[item.id];
        expect(text?.title, `${locale} ${item.id}`).toBeTruthy();
        expect(text.description, `${locale} ${item.id}`).toBeTruthy();
        if (item.template === 'content') {
          expect(text.h1).toBeTruthy();
          expect(text.navLabel).toBeTruthy();
          (text.sections ?? []).forEach((section) => expect(section.heading).toBeTruthy());
        }
        if (OUTCOME_PAGES.includes(item.id)) {
          expect(text.lead, `${locale} ${item.id}`).toBeTruthy();
          expect(text.points, `${locale} ${item.id}`).toHaveLength(3);
          text.points.forEach((point) => expect(point.title && point.text).toBeTruthy());
        }
      }
    }
  });

  it('gives every page a unique title and description in each language, of a length search results show', () => {
    for (const locale of LOCALE_CODES) {
      const texts = PAGES.map((item) => COPY[locale].pages[item.id]);
      expect(new Set(texts.map((text) => text.title)).size, locale).toBe(PAGES.length);
      expect(new Set(texts.map((text) => text.description)).size, locale).toBe(PAGES.length);
      texts.forEach((text) => {
        expect(text.title.length, text.title).toBeLessThanOrEqual(70);
        expect(text.description.length, text.description).toBeLessThanOrEqual(160);
      });
    }
  });

  it('marks every Kiswahili string for review by a native speaker', () => {
    const dir = path.resolve(import.meta.dirname, '../copy');
    for (const file of fs.readdirSync(dir).filter((name) => name.endsWith('.sw.js'))) {
      fs.readFileSync(path.join(dir, file), 'utf8').split('\n').forEach((line, index) => {
        const strings = line.replace(/\/\/.*$/, '').match(/'[^']+'|`[^`]+`/g) ?? [];
        // The farmers' quotes stay in their own words (English), so they are not translations.
        const quote = /^\s*quote: '/.test(line);
        if (strings.length > 0 && !quote) expect(line, `${file}:${index + 1}`).toContain('// REVIEW');
      });
    }
  });

  it('names each language in that language for the switch', () => {
    expect(LOCALES.en.name).toBe('English');
    expect(LOCALES.sw.name).toBe('Kiswahili');
  });
});
