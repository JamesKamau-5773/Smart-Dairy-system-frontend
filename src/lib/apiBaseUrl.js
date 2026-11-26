import { ENVIRONMENTS } from '../site/config.js';

// The build sets VITE_API_BASE_URL per environment from src/site/config.js (vite.config.js);
// without it (tests) the local backend.
const DEFAULT_API_BASE_URL = `${ENVIRONMENTS.local.apiOrigin}/api`;

export function toApiBaseUrl(value = DEFAULT_API_BASE_URL) {
  const baseUrl = String(value).trim().replace(/\/+$/, '');

  return /\/api$/i.test(baseUrl) ? baseUrl : `${baseUrl}/api`;
}

export const API_BASE_URL = toApiBaseUrl(import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL);
export const BACKEND_BASE_URL = API_BASE_URL.replace(/\/api$/i, '');
