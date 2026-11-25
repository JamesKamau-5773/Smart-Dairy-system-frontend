import path from 'node:path';
import { placeholders } from './config.js';
import { pageContent } from './content.js';
import { PAGES } from './pages.js';
import { renderDocument } from './renderDocument.js';

/**
 * Renders the home page (index.html) from src/site/ at build time and in dev.
 * The SPA shell (app.html) is left untouched.
 */
export function sitePlugin() {
  return {
    name: 'maziwa-site',
    buildStart() {
      const remaining = placeholders();
      if (remaining.length > 0) {
        this.warn(`Public pages still use placeholder values: ${remaining.join(', ')}. Update src/site/config.js.`);
      }
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (path.basename(ctx.filename) !== 'index.html') return html;
        return renderDocument(html, pageContent(PAGES.find((page) => page.path === '/'), 'en'));
      },
    },
  };
}
