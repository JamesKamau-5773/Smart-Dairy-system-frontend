import { describe, expect, it, vi } from 'vitest';
import { ENVIRONMENTS } from '../config.js';
import { environmentName, resolveEnvironment, toOrigin } from '../environment.js';

const withPreview = (apiOrigin) => ({ ...ENVIRONMENTS, preview: { apiOrigin } });

describe('build environment', () => {
  it('maps Vercel\'s VERCEL_ENV to production, preview or local', () => {
    expect(environmentName('production')).toBe('production');
    expect(environmentName('preview')).toBe('preview');
    expect(environmentName('development')).toBe('local');
    expect(environmentName(undefined)).toBe('local');
  });

  it('calls the production API in production', () => {
    expect(resolveEnvironment({ vercelEnv: 'production' })).toEqual({ name: 'production', apiOrigin: 'https://api.maziwasmart.co.ke' });
  });

  it('calls the local backend locally, unless VITE_API_BASE_URL overrides it', () => {
    expect(resolveEnvironment({}).apiOrigin).toBe('http://localhost:5000');
    expect(resolveEnvironment({ apiOverride: 'http://api.e2e.test/api' }).apiOrigin).toBe('http://api.e2e.test');
  });

  it('builds a preview with no API, warning that app routes show the no-API screen', () => {
    expect(ENVIRONMENTS.preview.apiOrigin).toBeNull();
    const warn = vi.fn();
    expect(resolveEnvironment({ vercelEnv: 'preview', warn })).toEqual({ name: 'preview', apiOrigin: null });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('No API in preview builds'));
  });

  it('ignores VITE_API_BASE_URL on a preview with no API, so it can\'t point at production', () => {
    const warn = vi.fn();
    expect(resolveEnvironment({ vercelEnv: 'preview', apiOverride: 'https://api.maziwasmart.co.ke', warn }).apiOrigin).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ignored'));
  });

  it('stops a production build with no API', () => {
    expect(() => resolveEnvironment({ vercelEnv: 'production', environments: { ...ENVIRONMENTS, production: { apiOrigin: null } } })).toThrow(/production/);
  });

  it('stops a preview build pointed at the production API', () => {
    expect(() => resolveEnvironment({ vercelEnv: 'preview', environments: withPreview('https://api.maziwasmart.co.ke/') })).toThrow(/must not use the production API/);
  });

  it('uses the configured preview API, ignoring VITE_API_BASE_URL on Vercel so the CSP matches', () => {
    const warn = vi.fn();
    const environment = resolveEnvironment({ vercelEnv: 'preview', apiOverride: 'https://api.maziwasmart.co.ke', environments: withPreview('https://api-staging.example.test'), warn });
    expect(environment).toEqual({ name: 'preview', apiOrigin: 'https://api-staging.example.test' });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ignored'));
  });

  it('reduces addresses to their origin', () => {
    expect(toOrigin('https://api.example.test/api/')).toBe('https://api.example.test');
  });
});
