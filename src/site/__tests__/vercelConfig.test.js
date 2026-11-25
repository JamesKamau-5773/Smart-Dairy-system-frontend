// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_REWRITE_SOURCE, buildVercelConfig, vercelJson } from '../vercelConfig.js';

const root = path.resolve(import.meta.dirname, '../../..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

describe('vercel.json', () => {
  const config = buildVercelConfig({ indexHtml });

  it('is up to date with src/site/ (run `npm run vercel-config`)', () => {
    expect(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')).toBe(vercelJson({ indexHtml }));
  });

  it('serves each public page from its file, then the app for everything else', () => {
    expect(config.rewrites).toContainEqual({ source: '/sw', destination: '/sw.html' });
    expect(config.rewrites).toContainEqual({ source: '/features/milk-records', destination: '/features/milk-records.html' });
    expect(config.rewrites).toContainEqual({ source: '/sw/about', destination: '/sw/about.html' });
    expect(config.rewrites.at(-1)).toEqual({ source: APP_REWRITE_SOURCE, destination: '/app.html' });
    expect(config.trailingSlash).toBe(false);
  });
});
