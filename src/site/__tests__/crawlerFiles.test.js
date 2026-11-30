import { describe, expect, it } from 'vitest';
import { APP_PATHS, INDEXNOW_KEY } from '../config.js';
import { INDEXNOW_KEY_FILE, LINK_PREVIEW_CRAWLERS, NAMED_CRAWLERS, crawlerFiles, llmsTxt, robotsTxt, sitemapXml } from '../crawlerFiles.js';
import { PAGES, allVersions, localePath } from '../pages.js';

const BOTH = { publishedLocales: ['en', 'sw'] };
const allPublished = { pages: PAGES.map((page) => ({ ...page, status: 'published' })) };

// robots.txt evaluation as RFC 9309 describes it, for tests: the group naming the crawler
// (or `*`), then the longest matching rule; `$` ends a pattern, `*` matches anything.
const groupsOf = (robots) => robots.split('\n\n').map((block) => ({
  agents: [...block.matchAll(/^User-agent: (.+)$/gm)].map((match) => match[1].toLowerCase()),
  rules: [...block.matchAll(/^(Allow|Disallow): (.+)$/gm)].map(([, kind, pattern]) => ({
    kind,
    pattern,
    regex: new RegExp(`^${pattern.replace(/[.?+()]/g, '\\$&').replace(/\*/g, '.*')}`),
  })),
})).filter((group) => group.agents.length > 0);
const allowed = (robots, pathname, agent = 'SomeBot') => {
  const groups = groupsOf(robots);
  const group = groups.find((item) => item.agents.includes(agent.toLowerCase())) ?? groups.find((item) => item.agents.includes('*'));
  const matches = group.rules.filter((rule) => rule.regex.test(pathname)).sort((a, b) => b.pattern.length - a.pattern.length);
  return matches.length === 0 || matches[0].kind === 'Allow';
};

describe('robots.txt', () => {
  const robots = robotsTxt();

  it('names every search and AI crawler in one group with the same rules as *', () => {
    const [first] = groupsOf(robots);
    expect(first.agents).toEqual(['*', ...NAMED_CRAWLERS.map((name) => name.toLowerCase())]);
    expect(NAMED_CRAWLERS).toEqual(['Googlebot', 'Bingbot', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']);
    for (const agent of ['*', ...NAMED_CRAWLERS]) expect(allowed(robots, '/', agent), agent).toBe(true);
  });

  it('allows a published page with a query string, as shared links carry one', () => {
    for (const pathname of ['/?utm_source=whatsapp', '/?fbclid=abc']) expect(allowed(robots, pathname), pathname).toBe(true);
    expect(allowed(robots, '/register?next=/app')).toBe(true);
  });

  it('allows the published pages, their assets and the crawler files', () => {
    for (const pathname of ['/', '/assets/landing-abc.css', '/images/landing/calf-640.avif', '/brand/logo-horizontal.svg', '/sitemap.xml', '/llms.txt', `/${INDEXNOW_KEY_FILE}`]) {
      expect(allowed(robots, pathname), pathname).toBe(true);
    }
  });

  it('keeps /login, /register and /demo crawlable so their noindex is seen', () => {
    Object.values(APP_PATHS).forEach((pathname) => expect(allowed(robots, pathname), pathname).toBe(true));
  });

  it('blocks every app route, including ones it does not list, and draft pages', () => {
    for (const pathname of ['/app', '/dashboard', '/operations/herd', '/finance/ledger', '/platform', '/shared/statement/abc', '/profile', '/feeding', '/features/feed-planning', '/sw/features/milk-records', '/sw']) {
      expect(allowed(robots, pathname), pathname).toBe(false);
    }
  });

  it('opens a page once it is published', () => {
    expect(allowed(robotsTxt(allPublished), '/features/milk-records')).toBe(true);
    expect(allowed(robotsTxt({ ...allPublished, ...BOTH }), '/sw/features/milk-records')).toBe(true);
    expect(allowed(robotsTxt(allPublished), '/features/milk-records/extra')).toBe(false);
  });

  it('points at the sitemap on the canonical host', () => {
    expect(robots).toContain('Sitemap: https://www.maziwasmart.co.ke/sitemap.xml');
  });
});

describe('robots.txt for link previews', () => {
  const robots = robotsTxt();

  it('lets WhatsApp, Facebook, LinkedIn, X and Slack fetch every public page, drafts included', () => {
    expect(LINK_PREVIEW_CRAWLERS).toEqual(['facebookexternalhit', 'Facebot', 'WhatsApp', 'LinkedInBot', 'Twitterbot', 'Slackbot', 'Slackbot-LinkExpanding']);
    for (const agent of LINK_PREVIEW_CRAWLERS) {
      for (const { page, locale } of allVersions()) {
        const pathname = localePath(page, locale);
        expect(allowed(robots, pathname, agent), `${agent} ${pathname}`).toBe(true);
        expect(allowed(robots, `${pathname}?utm_source=share`, agent), `${agent} ${pathname}?`).toBe(true);
      }
      expect(allowed(robots, '/brand/og-image.png', agent), agent).toBe(true);
    }
  });

  it('keeps them out of the app', () => {
    for (const agent of LINK_PREVIEW_CRAWLERS) {
      for (const pathname of ['/dashboard', '/app', '/shared/statement/abc', '/features/milk-records/extra']) {
        expect(allowed(robots, pathname, agent), `${agent} ${pathname}`).toBe(false);
      }
    }
  });
});

describe('sitemap.xml', () => {
  it('lists the indexable pages only', () => {
    const xml = sitemapXml();
    expect(xml.match(/<loc>[^<]+<\/loc>/g)).toEqual([
      '/', '/features/milk-records', '/features/milk-drop-alerts', '/features/milk-safety',
      '/features/milk-sales', '/features/breeding-records', '/features/farm-workers',
    ].map((pathname) => `<loc>https://www.maziwasmart.co.ke${pathname}</loc>`));
    expect(xml).not.toContain('hreflang');
    expect(xml).not.toContain('feed-planning');
  });

  it('adds hreflang alternates for each language once published', () => {
    const xml = sitemapXml(BOTH);
    const locs = xml.match(/<loc>[^<]+<\/loc>/g);
    expect(locs).toContain('<loc>https://www.maziwasmart.co.ke/sw</loc>');
    expect(locs).toContain('<loc>https://www.maziwasmart.co.ke/sw/features/milk-safety</loc>');
    expect(xml.match(/hreflang="sw-KE" href="https:\/\/www\.maziwasmart\.co\.ke\/sw"/g)).toHaveLength(2);
  });

  it('includes lastmod when a page sets it', () => {
    const pages = PAGES.map((page) => (page.id === 'home' ? { ...page, lastmod: '2026-11-25' } : page));
    expect(sitemapXml({ pages })).toContain('<lastmod>2026-11-25</lastmod>');
  });
});

describe('llms.txt', () => {
  const text = llmsTxt();
  const links = (body) => [...body.matchAll(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g)].map((match) => match[2]);

  // The checks Lighthouse's "llms.txt follows recommendations" audit makes, plus llmstxt.org's layout.
  it('follows the llms.txt format', () => {
    expect(text.split('\n')[0]).toBe('# Maziwa Smart');
    expect(text.length).toBeGreaterThanOrEqual(50);
    expect(text).toMatch(/^> .+/m);
    expect(text).toMatch(/^## Optional$/m);
    expect(links(text).length).toBeGreaterThan(0);
    // Every URL is a Markdown link, never bare.
    const bare = text.replace(/\]\(https:\/\/[^)]+\)/g, '').match(/https?:\/\//g);
    expect(bare).toBeNull();
  });

  it('lists the same pages as the sitemap, and no drafts', () => {
    for (const options of [{}, BOTH, allPublished, { ...allPublished, ...BOTH }]) {
      const sitemapUrls = [...sitemapXml(options).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
      const pagesSection = llmsTxt(options).split('## On the home page')[0] + (llmsTxt(options).split('## Kiswahili')[1]?.split('## Optional')[0] ?? '');
      expect(links(pagesSection).sort()).toEqual(sitemapUrls.sort());
    }
  });
});

describe('generated files', () => {
  it('serves the IndexNow key at /<key>.txt', () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/);
    expect(crawlerFiles()[INDEXNOW_KEY_FILE].source).toBe(INDEXNOW_KEY);
  });

  it('gives each file its content type', () => {
    const files = crawlerFiles();
    expect(files['robots.txt'].contentType).toMatch(/^text\/plain/);
    expect(files['llms.txt'].contentType).toMatch(/^text\/plain/);
    expect(files['sitemap.xml'].contentType).toMatch(/^application\/xml/);
  });
});
