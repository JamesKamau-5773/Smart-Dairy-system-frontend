import { defineConfig } from 'vitest/config';
import path from 'path';
import { ENVIRONMENTS } from './src/site/config.js';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    // Vercel sets VITE_API_BASE_URL to the production API; tests always use the local one.
    env: { VITE_API_BASE_URL: ENVIRONMENTS.local.apiOrigin },
    // Playwright owns e2e/; Vitest would otherwise pick up its *.spec.js files.
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
  }
});
