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
 * @param {{ vercelEnv?: string, apiOverride?: string, environments?: typeof ENVIRONMENTS, warn?: (message: string) => void }} options
 * @returns {{ name: 'production' | 'preview' | 'local', apiOrigin: string }}
 */
export function resolveEnvironment({ vercelEnv, apiOverride, environments = ENVIRONMENTS, warn = () => {} } = {}) {
  const name = environmentName(vercelEnv);
  const configured = environments[name].apiOrigin;

  if (name === 'local') {
    return { name, apiOrigin: toOrigin(apiOverride || configured) };
  }

  if (!configured) {
    throw new Error(`No API address for ${name} deployments. Set ENVIRONMENTS.${name}.apiOrigin in src/site/config.js (never the production API for previews).`);
  }
  if (apiOverride && toOrigin(apiOverride) !== toOrigin(configured)) {
    warn(`VITE_API_BASE_URL (${apiOverride}) is ignored on Vercel; ${name} builds use ENVIRONMENTS.${name}.apiOrigin (${configured}) from src/site/config.js.`);
  }
  if (name === 'preview' && toOrigin(configured) === toOrigin(environments.production.apiOrigin)) {
    throw new Error('Preview deployments must not use the production API. Point ENVIRONMENTS.preview.apiOrigin in src/site/config.js at a staging API.');
  }
  return { name, apiOrigin: toOrigin(configured) };
}
