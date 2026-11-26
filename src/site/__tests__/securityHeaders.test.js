// @vitest-environment node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CSP_REPORT_URI } from '../config.js';
import { CSP_HEADER, contentSecurityPolicy, headersFor, inlineScriptHashes } from '../securityHeaders.js';

const root = path.resolve(import.meta.dirname, '../../..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const directives = (policy) => Object.fromEntries(policy.split('; ').map((part) => {
  const [name, ...sources] = part.split(' ');
  return [name, sources];
}));

describe('Content-Security-Policy', () => {
  const policy = directives(contentSecurityPolicy({ apiOrigin: 'https://api.example.test', scriptHashes: ["'sha256-abc'"] }));

  it('allows only this site, the environment\'s API and the photo host', () => {
    expect(policy['default-src']).toEqual(["'self'"]);
    expect(policy['connect-src']).toEqual(["'self'", 'https://api.example.test']);
    expect(policy['img-src']).toEqual(["'self'", 'data:', 'blob:', 'https://res.cloudinary.com', 'https://api.example.test']);
    expect(policy['script-src']).toEqual(["'self'", "'sha256-abc'"]);
    expect(policy['font-src']).toEqual(["'self'"]);
    expect(policy['frame-src']).toEqual(['blob:']);
  });

  it('blocks plugins, base and form hijacking, and framing', () => {
    expect(policy['object-src']).toEqual(["'none'"]);
    expect(policy['base-uri']).toEqual(["'self'"]);
    expect(policy['form-action']).toEqual(["'self'"]);
    expect(policy['frame-ancestors']).toEqual(["'none'"]);
  });

  it('never allows inline or eval\'d script', () => {
    expect(policy['script-src']).not.toContain("'unsafe-inline'");
    expect(policy['script-src']).not.toContain("'unsafe-eval'");
  });

  it('hashes index.html\'s one executable inline script, and not the JSON-LD', () => {
    const body = indexHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
    expect(inlineScriptHashes(indexHtml)).toEqual([`'sha256-${createHash('sha256').update(body).digest('base64')}'`]);
    expect(inlineScriptHashes('<script type="application/ld+json">{}</script><script src="/a.js"></script>')).toEqual([]);
  });

  it('starts in report-only mode', () => {
    expect(CSP_HEADER).toBe('Content-Security-Policy-Report-Only');
  });
});

describe('CSP reporting', () => {
  const keys = (headers) => headers.map((item) => item.key);

  it('sends no report-uri, report-to or Reporting-Endpoints while CSP_REPORT_URI is empty', () => {
    expect(CSP_REPORT_URI).toBe('');
    const headers = headersFor({ apiOrigin: 'https://api.example.test' });
    const policy = headers.find((item) => item.key === CSP_HEADER).value;
    expect(policy).not.toMatch(/report-uri|report-to/);
    expect(keys(headers)).not.toContain('Reporting-Endpoints');
  });

  it('sends report-uri, report-to and a matching Reporting-Endpoints once it is set', () => {
    const reportUri = 'https://reports.example.test/csp';
    const headers = headersFor({ apiOrigin: 'https://api.example.test', reportUri });
    const policy = directives(headers.find((item) => item.key === CSP_HEADER).value);
    expect(policy['report-uri']).toEqual([reportUri]);
    expect(policy['report-to']).toEqual(['csp-endpoint']);
    expect(headers).toContainEqual({ key: 'Reporting-Endpoints', value: `csp-endpoint="${reportUri}"` });
  });

  it('refuses a report URI that is not https', () => {
    expect(() => headersFor({ apiOrigin: null, reportUri: 'http://reports.example.test/csp' })).toThrow(/https/);
  });
});
