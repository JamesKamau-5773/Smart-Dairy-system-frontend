import { ENVIRONMENTS } from './config.js';

/** "https://api.example.com/api/" -> "https://api.example.com". */
export const toOrigin = (url) => new URL(url).origin;

/**
 * Which deployment a build is for, from Vercel's VERCEL_ENV: "production", "preview", or
 * anything else (unset, "development") meaning a local build.
 */
export const environmentName = (vercelEnv) => {
  if (vercelEnv === 'production') return 'production';
  if (vercelEnv === 'preview') return 'preview';
  return 'local';
};

/**
 * The environment a build targets and the API origin it calls.
 *
 * On Vercel the address comes only from ENVIRONMENTS, so the CSP generated into vercel.json
 * always allows the API the build calls; a VITE_API_BASE_URL set there is ignored (with a
 * warning). Locally VITE_API_BASE_URL may override it (e2e mock, another backend port).
 *
 * A preview with no API (apiOrigin null) builds: its public pages work, and every app route
 * shows one "No API in preview builds" screen (src/pages/NoApiPage.jsx). A preview pointed at
 * the production API stops the build. Production must have an API.
 *
 * @param {{ vercelEnv?: string, apiOverride?: string, environments?: typeof ENVIRONMENTS, warn?: (message: string) => void }} options
 * @returns {{ name: 'production' | 'preview' | 'local', apiOrigin: string | null }}
 */
export function resolveEnvironment({ vercelEnv, apiOverride, environments = ENVIRONMENTS, warn = () => {} } = {}) {
  const name = environmentName(vercelEnv);
  const configured = environments[name].apiOrigin;

  if (name === 'local') {
    return { name, apiOrigin: toOrigin(apiOverride || configured) };
  }

  if (!configured && name === 'production') {
    throw new Error('No API address for production deployments. Set ENVIRONMENTS.production.apiOrigin in src/site/config.js.');
  }
  if (apiOverride && (!configured || toOrigin(apiOverride) !== toOrigin(configured))) {
    warn(`VITE_API_BASE_URL (${apiOverride}) is ignored on Vercel; ${name} builds use ENVIRONMENTS.${name}.apiOrigin (${configured ?? 'none'}) from src/site/config.js.`);
  }
  if (!configured) {
    warn('This preview has no API (ENVIRONMENTS.preview.apiOrigin is empty): app routes show "No API in preview builds".');
    return { name, apiOrigin: null };
  }
  if (name === 'preview' && toOrigin(configured) === toOrigin(environments.production.apiOrigin)) {
    throw new Error('Preview deployments must not use the production API. Point ENVIRONMENTS.preview.apiOrigin in src/site/config.js at a staging API.');
  }
  return { name, apiOrigin: toOrigin(configured) };
}
