// @vitest-environment node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CSP_HEADER, contentSecurityPolicy, inlineScriptHashes } from '../securityHeaders.js';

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
