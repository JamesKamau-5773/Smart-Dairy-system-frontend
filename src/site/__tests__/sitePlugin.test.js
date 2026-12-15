import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { INDEXNOW_KEY, SITE } from '../config.js';
import { OUTCOME_PAGES, PHOTOS, SHOWCASE_SCREENS, pageContent } from '../content.js';
import { copyFor } from '../copy/index.js';
import { buildJsonLd } from '../jsonLd.js';
import { PAGES, allVersions, localePath, outputFile, pageUrl } from '../pages.js';
import { photoVariants } from '../parts/picture.js';
import { renderDocument } from '../renderDocument.js';
import { faq } from '../sections/faq.js';
import { siteFooter } from '../sections/siteFooter.js';
import { testimonials } from '../sections/testimonials.js';
import { fontPreloads, inlineStylesheets, sitePlugin } from '../sitePlugin.js';

const root = path.resolve(import.meta.dirname, '../../..');
const readRoot = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const template = readRoot('index.html');

const page = (id) => PAGES.find((item) => item.id === id);
const content = (id = 'home', locale = 'en', options) => pageContent(page(id), locale, options);
const render = (id = 'home', locale = 'en', options = {}) => renderDocument(template, content(id, locale, options), { year: 2026, ...options });
const count = (html, pattern) => (html.match(pattern) ?? []).length;
const occurrences = (html, text) => html.split(text).length - 1;
const jsonLdOf = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const types = (html) => jsonLdOf(html)['@graph'].map((node) => node['@type']);
const BOTH = { publishedLocales: ['en', 'sw'] };

afterEach(() => {
  SITE.email = '';
});

describe('every public page', () => {
  it.each(allVersions().map(({ page: item, locale }) => [outputFile(item, locale), item.id, locale]))('%s is a complete document', (_file, id, locale) => {
    const html = render(id, locale);
    expect(html).not.toMatch(/\{\{[A-Z_]+\}\}|<!-- site:/);
    expect(html).toContain(`<html lang="${locale === 'en' ? 'en-KE' : 'sw-KE'}" data-page="${id}">`);
    expect(html).toContain(`<link rel="canonical" href="${pageUrl(page(id), locale)}" />`);
    expect(count(html, /<h1[\s>]/g)).toBe(1);
    expect(count(html, /<main[\s>]/g)).toBe(1);
    expect(count(html, /<header[\s>]/g)).toBe(1);
    expect(count(html, /<footer[\s>]/g)).toBe(1);
    expect(html).toContain(`<title>${content(id, locale).meta.title}</title>`);
    expect(html).toContain('<meta property="og:image" content="https://www.maziwasmart.co.ke/brand/og-image.png" />');
  });

  it.each(allVersions().map(({ page: item, locale }) => [outputFile(item, locale), item.id, locale]))('%s has Open Graph and Twitter tags for link previews', (_file, id, locale) => {
    const html = render(id, locale);
    const { meta } = content(id, locale);
    const tag = (attr, key) => html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)" />`))?.[1];
    expect(tag('property', 'og:title')).toBe(meta.title);
    expect(tag('property', 'og:description')).toBe(meta.ogDescription ?? meta.description);
    expect(tag('property', 'og:url')).toBe(pageUrl(page(id), locale));
    expect(tag('property', 'og:type')).toBe('website');
    expect(tag('property', 'og:image')).toMatch(/^https:\/\/www\.maziwasmart\.co\.ke\//);
    expect(tag('property', 'og:image:alt')).toBeTruthy();
    expect(tag('name', 'twitter:card')).toBe('summary_large_image');
    expect(tag('name', 'twitter:title')).toBe(meta.title);
    expect(tag('name', 'twitter:image')).toBe(tag('property', 'og:image'));
  });

  it('indexes published English pages only, until more pages and languages are published', () => {
    for (const id of ['home', 'milkRecords', 'farmWorkers']) {
      expect(render(id, 'en'), id).toContain('<meta name="robots" content="index, follow, max-image-preview:large" />');
    }
    for (const [id, locale] of [['home', 'sw'], ['milkRecords', 'sw'], ['feedPlanning', 'en'], ['about', 'sw']]) {
      expect(render(id, locale), `${id} ${locale}`).toContain('<meta name="robots" content="noindex, nofollow" />');
    }
  });

  it('adds reciprocal hreflang and og:locale:alternate once both languages are published', () => {
    expect(render('home', 'en')).not.toContain('rel="alternate"');
    for (const locale of ['en', 'sw']) {
      const html = render('home', locale, BOTH);
      expect(html).toContain('<link rel="alternate" hreflang="en-KE" href="https://www.maziwasmart.co.ke/" />');
      expect(html).toContain('<link rel="alternate" hreflang="sw-KE" href="https://www.maziwasmart.co.ke/sw" />');
      expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://www.maziwasmart.co.ke/" />');
    }
    expect(render('home', 'en', BOTH)).toContain('<meta property="og:locale:alternate" content="sw_KE" />');
    expect(render('home', 'sw', BOTH)).toContain('<meta property="og:locale" content="sw_KE" />');
  });

  it('links a page to its other language only when that version is published or the page is a draft', () => {
    expect(render('home', 'en')).not.toContain('data-locale-switch');
    expect(render('home', 'sw')).toContain('<a href="/" hreflang="en-KE" lang="en" data-locale-switch="en"');
    expect(render('milkRecords', 'en')).not.toContain('data-locale-switch');
    expect(render('feedPlanning', 'en')).toContain('<a href="/sw/features/feed-planning" hreflang="sw-KE" lang="sw" data-locale-switch="sw"');
    expect(render('home', 'en', BOTH)).toMatch(/<a href="\/sw" hreflang="sw-KE" lang="sw" data-locale-switch="sw" class="[^"]+">Kiswahili<\/a>/);
  });

  it('escapes HTML in content', () => {
    const html = faq({ title: 'FAQ', items: [{ q: 'Is <b>this</b> safe?', a: 'Yes & "quoted"' }] });
    expect(html).toContain('Is &lt;b&gt;this&lt;/b&gt; safe?');
    expect(html).toContain('Yes &amp; &quot;quoted&quot;');
  });

  it('keeps `$` sequences in content as written', () => {
    const text = content();
    const html = renderDocument(template, { ...text, faq: { ...text.faq, items: [{ q: 'Price $& more', a: '$1' }] } });
    expect(html).toContain('Price $&amp; more');
  });

  it('refuses a template with a placeholder missing', () => {
    expect(() => renderDocument(template.replace('<!-- site:page -->', ''), content())).toThrow(/site:page/);
  });

  it('leaves the SPA shell untouched', () => {
    const appHtml = readRoot('app.html');
    const plugin = sitePlugin();
    plugin.configResolved({ command: 'serve' });
    expect(plugin.transformIndexHtml.handler(appHtml, { filename: path.join(root, 'app.html') })).toBe(appHtml);
    expect(appHtml).toContain('<meta name="robots" content="noindex, nofollow" />');
  });
});

describe('home page', () => {
  it('has the sections in the approved order', () => {
    const html = render();
    const order = ['id="top"', 'id="features"', 'id="stories"', 'id="product"', 'id="app"', 'steps-title', 'id="faq"', 'cta-title'];
    const positions = order.map((marker) => html.indexOf(marker));
    expect(positions.every((position) => position > -1)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('keeps section links on the page, and points them home from other pages', () => {
    expect(render()).toContain('<a href="#features"');
    expect(render('about')).toContain('<a href="/#features"');
    expect(render('about', 'sw')).toContain('<a href="/sw#features"');
  });

  it('links each outcome card to its page, in its language', () => {
    for (const locale of ['en', 'sw']) {
      const html = render('home', locale);
      const strip = html.slice(html.indexOf('id="features"'), html.indexOf('id="stories"'));
      const hrefs = [...strip.matchAll(/<a href="([^"]+)"/g)].map((match) => match[1]);
      expect(hrefs, locale).toEqual(OUTCOME_PAGES.map((id) => localePath(page(id), locale)));
      expect(count(strip, /<h2 /g), locale).toBe(6);
      expect(strip, locale).not.toContain('<svg');
    }
  });

  it('marks the farmers\' English quotes on the Kiswahili page', () => {
    expect(render()).not.toContain('<blockquote lang=');
    expect(count(render('home', 'sw'), /<blockquote lang="en"/g)).toBe(content().testimonials.items.length);
  });
});

describe('content pages', () => {
  it('render an outcome page\'s headline, promise, call to action and three proof points', () => {
    const html = render('milkSafety');
    const { meta, header } = content('milkSafety');
    expect(html).toMatch(new RegExp(`<h1 id="page-title"[^>]*>${meta.h1}</h1>`));
    expect(html).toContain(`>${meta.lead}</p>`);
    expect(html).toContain(`>${header.start.label}</a></div>`);
    meta.points.forEach((point) => {
      expect(html).toMatch(new RegExp(`<h2 class="[^"]+">${point.title}</h2>`));
      expect(html).toContain(`>${point.text}</p>`);
    });
  });

  it('render a draft\'s heading and section outline, and nothing for empty text', () => {
    const html = render('feedPlanning');
    const { meta } = content('feedPlanning');
    expect(html).toMatch(new RegExp(`<h1 id="page-title"[^>]*>${meta.h1}</h1>`));
    meta.sections.forEach((section) => expect(html).toContain(`>${section.heading}</h2>`));
    expect(html).not.toMatch(/<p class="mt-4 text-\[17px\] leading-relaxed text-ink-700"><\/p>/);
  });

  it('render written paragraphs', () => {
    const text = content('about');
    const written = { ...text, meta: { ...text.meta, lead: 'Lead text.', sections: [{ heading: 'Why', body: ['One.', 'Two.'] }] } };
    const html = renderDocument(template, written);
    expect(html).toContain('Lead text.</p>');
    expect(html).toContain('>One.</p>');
    expect(html).toContain('>Two.</p>');
  });

  it('appear in the footer once published, and not while they are drafts', () => {
    const footer = (options) => siteFooter({ name: SITE.name, year: 2026, footer: pageContent(page('home'), 'en', options).footer });
    expect(footer()).toContain('<a href="/features/milk-records" class="inline-flex min-h-11 items-center py-1 text-mist-300 hover:text-white">Milk records</a>');
    expect(footer()).toContain('href="/features/farm-workers"');
    expect(footer()).not.toContain('href="/features/feed-planning"');
    const pages = PAGES.map((item) => (item.id === 'feedPlanning' ? { ...item, status: 'published' } : item));
    expect(footer({ pages })).toContain('href="/features/feed-planning"');
    expect(footer()).not.toContain('href="/sw/features/');
  });
});

describe('photos', () => {
  it('preloads the hero photo and the text font only, and lazy-loads every image but the header logo and hero', () => {
    const html = renderDocument(template, content(), { preload: ['<link rel="preload" as="font" href="/assets/m.woff2" crossorigin />'] });
    expect(count(html, /rel="preload" as="image"/g)).toBe(1);
    expect(count(html, /rel="preload" as="font"/g)).toBe(1);
    expect(html).not.toContain('href="/brand/logo-horizontal.svg" />');

    const images = html.match(/<img [^>]+>/g);
    const eager = images.filter((img) => !img.includes('loading="lazy"'));
    expect(eager).toHaveLength(2);
    expect(eager[0]).toContain('src="/brand/logo-horizontal.svg"');
    expect(eager[1]).toContain('fetchpriority="high"');
    expect(eager[1]).toContain(PHOTOS.hero.name);
    expect(render('about')).not.toContain('rel="preload" as="image"');
  });

  it('gives every photo alt text, every logo the product name or none, and every image dimensions', () => {
    for (const locale of ['en', 'sw']) {
      render('home', locale).match(/<img [^>]+>/g).forEach((img) => {
        expect(img).toMatch(img.includes('src="/brand/') ? /alt="(Maziwa Smart)?"/ : /alt="[^"]{10,}"/);
        expect(img).toMatch(/width="\d+" height="\d+"/);
      });
    }
  });

  it('offers AVIF and WebP for every photo and screenshot, and every variant exists on disk', () => {
    const html = render();
    const pictures = Object.keys(PHOTOS).length + SHOWCASE_SCREENS.length;
    expect(count(html, /<source type="image\/avif"/g)).toBe(pictures);
    expect(count(html, /<source type="image\/webp"/g)).toBe(pictures);
    [...Object.values(PHOTOS), ...SHOWCASE_SCREENS].flatMap(photoVariants).forEach(({ url }) => {
      expect(fs.existsSync(path.join(root, 'public', url)), `${url} missing: run npm run images`).toBe(true);
    });
  });

  it('serves phones a small hero, which sits under a flat scrim there, and preloads that same file', () => {
    const html = render();
    const sizes = '\\(min-width: 768px\\) 100vw, 160px';
    expect(html).toMatch(new RegExp(`<img src="/images/landing/calf-1200\\.jpg"[^>]+sizes="${sizes}"[^>]+fetchpriority="high"`));
    expect(html).toMatch(new RegExp(`<link rel="preload" as="image" type="image/avif" imagesrcset="/images/landing/calf-480\\.avif 480w[^"]*" imagesizes="${sizes}"`));
  });

  it('sizes the screenshots to the phone frames and lazy-loads them', () => {
    const html = render();
    SHOWCASE_SCREENS.forEach((shot) => {
      expect(html).toMatch(new RegExp(`<img src="/images/landing/${shot.name}-738\\.jpg"[^>]+sizes="\\(min-width: 544px\\) 224px, calc\\(50vw - 48px\\)"[^>]+loading="lazy"`));
    });
  });
});

describe('dashboard preview', () => {
  it('is one labelled image whose mock is hidden from screen readers and marked as sample data', () => {
    const html = render();
    const section = html.slice(html.indexOf('id="product"'), html.indexOf('id="app"'));
    expect(count(section, /role="img"/g)).toBe(1);
    expect(section).toMatch(/role="img" aria-label="[^"]*sample data"/);
    expect(section).toContain('aria-hidden="true" class="landing-tilt');
    expect(section).toContain('Sample data');
  });
});

describe('farmer stories', () => {
  const { testimonials: copy, testimonialsPhoto: photo } = content();

  it('renders one card per testimonial', () => {
    const html = testimonials({ copy, photo });
    expect(count(html, /<figure/g)).toBe(copy.items.length);
    copy.items.forEach(({ name }) => expect(html).toContain(escapeQuote(name)));
  });

  it('shows the lead line above the full quote, and only where the copy has one', () => {
    const [story] = copy.items;
    const html = testimonials({ copy, photo });
    expect(html.indexOf(`>${story.lead}</p>`)).toBeGreaterThan(-1);
    expect(html.indexOf(`>${story.lead}</p>`)).toBeLessThan(html.indexOf(`>${story.quote}</blockquote>`));
    expect(testimonials({ copy: { ...copy, items: [{ ...story, lead: '' }] }, photo })).not.toContain('<p class="m-0 text-[clamp(1.5rem');
  });

  it('adds a card when an entry is added to the copy', () => {
    const more = { ...copy, items: [...copy.items, { quote: 'Real quote', name: 'Wanjiru Farm', location: 'Nyeri County', herd: '8 cows' }] };
    expect(count(testimonials({ copy: more, photo }), /<figure/g)).toBe(copy.items.length + 1);
  });
});

describe('farmer stories links', () => {
  const part = (html, tag) => html.slice(html.indexOf(`<${tag}`), html.indexOf(`</${tag}>`));
  const linkTo = (link) => new RegExp(`<a href="${link.href}"[^>]*>${link.label}</a>`);
  const labels = (links) => links.map((link) => link.label);

  for (const locale of ['en', 'sw']) {
    const { site } = copyFor(locale);
    const stories = () => {
      const { header, footer } = content('home', locale);
      const product = footer.columns.find((column) => column.title === site.footer.product.title);
      return {
        header,
        product,
        nav: header.links.find((link) => link.label === site.nav.stories),
        footer: product.links.find((link) => link.label === site.footer.product.stories),
      };
    };

    it(`links the header and footer to the stories section on the page (${locale})`, () => {
      const { nav, footer } = stories();
      const html = render('home', locale);
      expect(part(html, 'header')).toMatch(linkTo(nav));
      expect(part(html, 'footer')).toMatch(linkTo(footer));
      expect(footer.href).toBe(nav.href);
      expect(html).toContain(`id="${nav.href.split('#')[1]}"`);
    });

    it(`keeps the stories link after Features in the header and after Dashboard in the footer (${locale})`, () => {
      const { header, product } = stories();
      expect(labels(header.links).indexOf(site.nav.stories)).toBe(labels(header.links).indexOf(site.nav.features) + 1);
      expect(labels(product.links).slice(0, 3)).toEqual([site.footer.product.features, site.footer.product.dashboard, site.footer.product.stories]);
    });
  }
});

function escapeQuote(text) {
  return text.replace(/"/g, '&quot;');
}

describe('contact details and actions', () => {
  it('builds every phone and WhatsApp link from SITE', () => {
    const html = render();
    const { contact } = content();
    expect(occurrences(html, 'href="tel:')).toBe(occurrences(html, `href="${contact.phone.href}"`));
    expect(occurrences(html, 'href="https://wa.me/')).toBe(occurrences(html, `href="${contact.whatsapp.href}"`));
    expect(occurrences(html, `href="${contact.whatsapp.href}"`)).toBe(4); // top bar, phone menu, closing CTA, footer
  });

  it('shows no email anywhere while SITE.email is empty', () => {
    for (const { page: item, locale } of allVersions()) {
      const html = renderDocument(template, pageContent(item, locale));
      expect(html).not.toContain('mailto:');
      expect(html).not.toMatch(/gmail/i);
      expect(JSON.stringify(jsonLdOf(html))).not.toContain('"email"');
    }
  });

  it('shows the business email in the footer and JSON-LD once it is set', () => {
    SITE.email = 'hello@example.co.ke';
    const html = render();
    expect(count(html, /href="mailto:hello@example\.co\.ke"/g)).toBe(1);
    const organization = jsonLdOf(html)['@graph'].find((node) => node['@type'] === 'Organization');
    expect(organization.email).toBe('hello@example.co.ke');
    expect(organization.contactPoint.email).toBe('hello@example.co.ke');
  });

  it('keeps the personal Gmail out of every committed file', () => {
    const files = ['src/site/config.js', 'design-reference/landing-reference.dc.html', 'index.html', 'app.html', 'README.md'];
    files.forEach((file) => expect(readRoot(file), file).not.toMatch(/gmail\.com/i));
  });

  it('renders every live demo control as the shared action button', () => {
    const html = render();
    const { demo } = content();
    const buttons = html.match(new RegExp(`<button type="button" data-action="${demo.action}"[^>]*>[\\s\\S]*?</button>`, 'g'));
    expect(buttons).toHaveLength(2); // hero and footer
    buttons.forEach((button) => expect(button).toContain(demo.label));
  });

  it('hides legal links until they have a page', () => {
    const { footer } = content();
    expect(siteFooter({ name: SITE.name, year: 2026, footer })).not.toContain('Privacy');
    const withPrivacy = { ...footer, legal: [{ label: 'Privacy', href: '/privacy' }] };
    expect(siteFooter({ name: SITE.name, year: 2026, footer: withPrivacy })).toContain('href="/privacy"');
  });
});

describe('schema.org JSON-LD', () => {
  const graphNode = (type, id = 'home', locale = 'en') => buildJsonLd(content(id, locale))['@graph'].find((node) => node['@type'] === type);

  it('emits Organization, WebSite, SoftwareApplication and FAQPage on the home page, a breadcrumb elsewhere, and the app on feature pages', () => {
    expect(types(render())).toEqual(['Organization', 'WebSite', 'SoftwareApplication', 'FAQPage']);
    expect(types(render('home', 'sw'))).toEqual(['Organization', 'WebSite', 'SoftwareApplication', 'FAQPage']);
    expect(types(render('worksOffline'))).toEqual(['Organization', 'WebSite', 'BreadcrumbList', 'SoftwareApplication']);
    expect(types(render('about'))).toEqual(['Organization', 'WebSite', 'BreadcrumbList']);
  });

  it('names the app and the page\'s feature on a feature page, in the page\'s language', () => {
    for (const locale of ['en', 'sw']) {
      const node = graphNode('SoftwareApplication', 'milkSales', locale);
      expect(node['@id']).toBe('https://www.maziwasmart.co.ke/#software');
      expect(node.featureList).toBe(content('milkSales', locale).meta.navLabel);
    }
  });

  it('gives every page but home a two-step breadcrumb trail in its own language', () => {
    expect(graphNode('BreadcrumbList', 'milkRecords').itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Maziwa Smart', item: 'https://www.maziwasmart.co.ke/' },
      { '@type': 'ListItem', position: 2, name: content('milkRecords').meta.navLabel, item: 'https://www.maziwasmart.co.ke/features/milk-records' },
    ]);
    expect(graphNode('BreadcrumbList', 'milkRecords', 'sw').itemListElement.map((crumb) => crumb.item)).toEqual([
      'https://www.maziwasmart.co.ke/sw',
      'https://www.maziwasmart.co.ke/sw/features/milk-records',
    ]);
  });

  it('mirrors the visible FAQ exactly, in the page\'s language', () => {
    for (const locale of ['en', 'sw']) {
      const node = graphNode('FAQPage', 'home', locale);
      expect(node.mainEntity.map((item) => [item.name, item.acceptedAnswer.text])).toEqual(content('home', locale).faq.items.map(({ q, a }) => [q, a]));
    }
    expect(graphNode('FAQPage', 'home', 'sw')['@id']).toBe('https://www.maziwasmart.co.ke/sw#faq');
  });

  it('describes one organisation on every page, with sameAs left out until profiles are filled in', () => {
    const organization = graphNode('Organization', 'about', 'sw');
    expect(organization['@id']).toBe('https://www.maziwasmart.co.ke/#organization');
    expect(organization.logo).toBe('https://www.maziwasmart.co.ke/brand/icon-512.png');
    expect(organization).not.toHaveProperty('sameAs');
  });

  it('gives the organisation and the website the other spelling of the name', () => {
    expect(graphNode('Organization').alternateName).toEqual(['MaziwaSmart']);
    expect(graphNode('WebSite', 'milkRecords').alternateName).toEqual(['MaziwaSmart']);
  });

  it('lists only filled-in sameAs profiles', () => {
    SITE.sameAs.facebook = 'https://www.facebook.com/example';
    try {
      expect(graphNode('Organization').sameAs).toEqual(['https://www.facebook.com/example']);
    } finally {
      SITE.sameAs.facebook = '';
    }
  });

  it('claims no ratings or reviews', () => {
    expect(JSON.stringify(buildJsonLd(content()))).not.toMatch(/aggregateRating|"review"/i);
  });

  it('claims no offers while subscriptions are not live', () => {
    expect(graphNode('SoftwareApplication')).not.toHaveProperty('offers');
  });

  it('is valid JSON inside the rendered page and cannot close its script tag', () => {
    const match = render().match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(match[1]).not.toContain('</');
    expect(JSON.parse(match[1])['@graph']).toHaveLength(4);
  });
});

describe('build output', () => {
  const bundleOf = (html) => ({
    'index.html': { type: 'asset', fileName: 'index.html', source: html },
    'assets/landing-abc.css': { type: 'asset', fileName: 'assets/landing-abc.css', source: 'body{margin:0}' },
    'assets/manrope-latin-wght-normal-XyZ1.woff2': { type: 'asset', fileName: 'assets/manrope-latin-wght-normal-XyZ1.woff2', source: '' },
    'assets/inter-latin-wght-normal-AbC2.woff2': { type: 'asset', fileName: 'assets/inter-latin-wght-normal-AbC2.woff2', source: '' },
  });
  // index.html as Vite emits it: the source stylesheet tag replaced by the hashed one.
  const built = template.replace('<link rel="stylesheet" href="/src/site/landing.css" />', '<link rel="stylesheet" crossorigin href="/assets/landing-abc.css">');

  it('inlines the stylesheet, preloads the text font, and preloads Inter from md up', () => {
    const bundle = bundleOf(built);
    expect(inlineStylesheets(built, bundle)).toContain('<style>body{margin:0}</style>');
    expect(inlineStylesheets(built, bundle)).not.toContain('landing-abc.css');
    expect(fontPreloads(bundle)).toEqual([
      '<link rel="preload" as="font" type="font/woff2" href="/assets/manrope-latin-wght-normal-XyZ1.woff2" crossorigin />',
      '<link rel="preload" as="font" type="font/woff2" href="/assets/inter-latin-wght-normal-AbC2.woff2" media="(min-width: 768px)" crossorigin />',
    ]);
  });

  it('writes every page in every language and the crawler files', () => {
    const bundle = bundleOf(built);
    const emitted = {};
    const plugin = sitePlugin();
    plugin.configResolved({ command: 'build' });
    expect(plugin.transformIndexHtml.handler(template, { filename: path.join(root, 'index.html') })).toBe(template);
    plugin.generateBundle.handler.call({ emitFile: ({ fileName, source }) => { emitted[fileName] = source; } }, {}, bundle);

    expect(bundle['index.html'].source).toContain('<html lang="en-KE" data-page="home">');
    expect(bundle['index.html'].source).toContain('<style>body{margin:0}</style>');
    const expected = allVersions().map(({ page: item, locale }) => outputFile(item, locale)).filter((file) => file !== 'index.html');
    expect(Object.keys(emitted).sort()).toEqual([...expected, 'robots.txt', 'sitemap.xml', 'llms.txt', `${INDEXNOW_KEY}.txt`].sort());
    expect(emitted['sw/features/milk-records.html']).toContain('<html lang="sw-KE" data-page="milkRecords">');
  });

  it('warns at build start while placeholders remain', () => {
    const warn = vi.fn();
    sitePlugin().buildStart.call({ warn });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('SITE.email'));
  });
});

describe('brand logo', () => {
  it('shows the supplied horizontal logo in the header, linking home, and no hand-drawn mark', () => {
    const html = render();
    const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
    expect(header).toMatch(/<a href="\/" aria-label="Maziwa Smart home"[^>]*>\s*<img src="\/brand\/logo-horizontal\.svg" width="117" height="40" alt=""/);
    expect(header).not.toContain('<svg');
    expect(render('home', 'sw')).toMatch(/<a href="\/sw" aria-label="Ukurasa wa mwanzo wa Maziwa Smart"/);
  });

  it('shows the white logo in the footer and the app drawing\'s sidebar', () => {
    const html = render();
    expect(html).toContain('<img src="/brand/logo-horizontal-white.svg" width="136" height="48" alt="Maziwa Smart"');
    expect(occurrences(html, 'src="/brand/logo-horizontal-white.svg"')).toBe(2);
    expect(html).not.toContain('Smart Dairy');
  });

});

describe('brand SVG files', () => {
  // Each logo once carried its artwork twice (href and the legacy xlink:href). Every browser
  // since 2019 reads href, so one copy renders identically at about half the size.
  const brandSvgs = fs.readdirSync(path.join(root, 'public/brand')).filter((file) => file.endsWith('.svg'));

  it.each(brandSvgs)('%s embeds its artwork at most once, with no xlink:href', (file) => {
    const svg = readRoot(`public/brand/${file}`);
    expect(count(svg, /data:image\/[a-z]+;base64,/g)).toBeLessThanOrEqual(1);
    expect(svg).not.toContain('xlink:href');
  });
});
