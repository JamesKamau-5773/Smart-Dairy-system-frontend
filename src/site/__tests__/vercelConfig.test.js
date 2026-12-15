// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ENVIRONMENTS } from '../config.js';
import { CSP_HEADER, headersFor, inlineScriptHashes } from '../securityHeaders.js';
import { APP_REWRITE_SOURCE, BUILD_COMMAND, buildVercelConfig, vercelJson } from '../vercelConfig.js';

const root = path.resolve(import.meta.dirname, '../../..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const directives = (policy) => Object.fromEntries(policy.split('; ').map((part) => {
  const [name, ...sources] = part.split(' ');
  return [name, sources];
}));
const header = (headers, key) => headers.find((item) => item.key === key)?.value;

describe('vercel.json', () => {
  const config = buildVercelConfig({ indexHtml });
  const [production, other] = config.headers;

  it('is up to date with src/site/ (run `npm run vercel-config`)', () => {
    expect(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')).toBe(vercelJson({ indexHtml }));
  });

  it('runs the unit tests before the build, so a failing test stops the deploy', () => {
    expect(config.buildCommand).toBe(BUILD_COMMAND);
    expect(BUILD_COMMAND).toMatch(/^npx vitest run && npm run build$/);
  });

  it('serves each public page from its file, then the app for everything else', () => {
    expect(config.rewrites).toContainEqual({ source: '/sw', destination: '/sw.html' });
    expect(config.rewrites).toContainEqual({ source: '/features/milk-records', destination: '/features/milk-records.html' });
    expect(config.rewrites).toContainEqual({ source: '/sw/about', destination: '/sw/about.html' });
    expect(config.rewrites.at(-1)).toEqual({ source: APP_REWRITE_SOURCE, destination: '/app.html' });
    expect(config.trailingSlash).toBe(false);
  });

  it('sends app routes to the app, and file paths and /.well-known/ to a real 404', () => {
    const appRoute = new RegExp(`^${APP_REWRITE_SOURCE}$`);
    for (const pathname of ['/dashboard', '/operations/animal/12', '/shared/statement/AbC-_9', '/verify-email', '/platform/two-factor']) {
      expect(appRoute.test(pathname), pathname).toBe(true);
    }
    for (const pathname of ['/llms.txt', '/.well-known/ard.json', '/.well-known/agent.json', '/agents.json', '/missing.png', '/.well-known/security.txt']) {
      expect(appRoute.test(pathname), pathname).toBe(false);
    }
  });

  it('sends the security headers on every host', () => {
    for (const rule of [production, other]) {
      expect(header(rule.headers, 'Strict-Transport-Security')).toBe('max-age=63072000; includeSubDomains');
      expect(header(rule.headers, 'X-Frame-Options')).toBe('DENY');
      expect(header(rule.headers, 'Cross-Origin-Opener-Policy')).toBe('same-origin');
      expect(header(rule.headers, 'X-Content-Type-Options')).toBe('nosniff');
      expect(header(rule.headers, 'Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    }
  });

  it('allows the production API on the production host only, and the preview API elsewhere', () => {
    expect(production.has).toEqual([{ type: 'host', value: 'www.maziwasmart.co.ke' }]);
    expect(other.missing).toEqual([{ type: 'host', value: 'www.maziwasmart.co.ke' }]);
    expect(directives(header(production.headers, CSP_HEADER))['connect-src']).toEqual(["'self'", ENVIRONMENTS.production.apiOrigin]);
    expect(header(other.headers, CSP_HEADER)).not.toContain(ENVIRONMENTS.production.apiOrigin);

    const staging = buildVercelConfig({ indexHtml, environments: { ...ENVIRONMENTS, preview: { apiOrigin: 'https://api-staging.example.test' } } });
    expect(directives(header(staging.headers[1].headers, CSP_HEADER))['connect-src']).toEqual(["'self'", 'https://api-staging.example.test']);
  });

  it('keeps every host but production out of search results', () => {
    expect(header(other.headers, 'X-Robots-Tag')).toBe('noindex, nofollow');
    expect(header(production.headers, 'X-Robots-Tag')).toBeUndefined();
  });

  it('builds the same headers as `vite preview` sends', () => {
    const scriptHashes = inlineScriptHashes(indexHtml);
    expect(production.headers).toEqual(headersFor({ apiOrigin: ENVIRONMENTS.production.apiOrigin, scriptHashes }));
  });
});
