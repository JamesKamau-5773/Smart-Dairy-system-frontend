import { ENVIRONMENTS } from '../site/config.js';

// The build sets VITE_API_BASE_URL per environment from src/site/config.js (vite.config.js):
// an address, or '' for a preview build with no API. Without it (tests): the local backend.
const DEFAULT_API_BASE_URL = `${ENVIRONMENTS.local.apiOrigin}/api`;

export function toApiBaseUrl(value = DEFAULT_API_BASE_URL) {
  const baseUrl = String(value).trim().replace(/\/+$/, '');

  return /\/api$/i.test(baseUrl) ? baseUrl : `${baseUrl}/api`;
}

/** Whether a build has an API: a preview build without one is built with an empty address. */
export const hasApi = (value) => value !== '';

const configured = import.meta.env.VITE_API_BASE_URL;
export const API_AVAILABLE = hasApi(configured);
export const API_BASE_URL = API_AVAILABLE ? toApiBaseUrl(configured || DEFAULT_API_BASE_URL) : null;
export const BACKEND_BASE_URL = API_BASE_URL ? API_BASE_URL.replace(/\/api$/i, '') : null;
