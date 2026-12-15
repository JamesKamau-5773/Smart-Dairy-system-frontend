import path from 'node:path';
import { placeholders } from './config.js';
import { pageContent } from './content.js';
import { crawlerFiles } from './crawlerFiles.js';
import { PAGES, allVersions, findVersion, outputFile } from './pages.js';
import { renderDocument } from './renderDocument.js';

// Fonts preloaded so text paints in them sooner: the text font (src/site/landing.css) everywhere,
// and Inter (numbers in `font-mono`) from md up, where the top bar shows the phone number above
// the fold. On phones that number is in the closed menu, so Inter isn't fetched early there.
const PRELOADED_FONTS = [
  { file: /^assets\/manrope-latin-wght-normal-[\w-]+\.woff2$/ },
  { file: /^assets\/inter-latin-wght-normal-[\w-]+\.woff2$/, media: '(min-width: 768px)' },
];

const STYLESHEET_LINK = /<link rel="stylesheet"[^>]*href="\/(assets\/[^"]+\.css)"[^>]*>/g;

/**
 * Inlines the page stylesheet Vite emitted, so first paint doesn't wait for a second request.
 * Exported for tests.
 */
export function inlineStylesheets(html, bundle) {
  return html.replace(STYLESHEET_LINK, (tag, fileName) => {
    const css = String(bundle[fileName]?.source ?? '');
    if (!css) throw new Error(`Stylesheet ${fileName} is not in the bundle`);
    if (/<\/style/i.test(css)) throw new Error(`${fileName} contains "</style" and can't be inlined`);
    return `<style>${css}</style>`;
  });
}

/** <link rel="preload"> for each preloaded font, once Vite has named the files. */
export function fontPreloads(bundle) {
  const fileNames = Object.keys(bundle);
  return PRELOADED_FONTS.flatMap(({ file, media }) => fileNames
    .filter((fileName) => file.test(fileName))
    .map((fileName) => `<link rel="preload" as="font" type="font/woff2" href="/${fileName}"${media ? ` media="${media}"` : ''} crossorigin />`));
}

/**
 * Renders the public pages from index.html (the one template) and writes the crawler files.
 *
 * - Dev: index.html is rendered for the requested page (see devServer.js), with Vite's own
 *   script and stylesheet tags.
 * - Build: Vite processes index.html once (hashed script and stylesheet tags); then every page
 *   in every language is rendered from that output, with the stylesheet inlined and the text
 *   fonts preloaded, and robots.txt, sitemap.xml, llms.txt and the IndexNow key are emitted.
 * The SPA shell (app.html) is left untouched.
 */
export function sitePlugin() {
  let command = 'serve';
  return {
    name: 'maziwa-site',
    configResolved(config) {
      command = config.command;
    },
    buildStart() {
      const remaining = placeholders();
      if (remaining.length > 0) {
        this.warn(`Public pages still use placeholder values: ${remaining.join(', ')}. Update src/site/config.js.`);
      }
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (command === 'build' || path.basename(ctx.filename) !== 'index.html') return html;
        const version = findVersion(ctx.originalUrl ?? '/') ?? { page: PAGES[0], locale: 'en' };
        return renderDocument(html, pageContent(version.page, version.locale));
      },
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const shell = bundle['index.html'];
        if (!shell) throw new Error('index.html is missing from the bundle');
        const template = inlineStylesheets(String(shell.source), bundle);
        const preload = fontPreloads(bundle);

        for (const { page, locale } of allVersions()) {
          const html = renderDocument(template, pageContent(page, locale), { preload });
          const fileName = outputFile(page, locale);
          if (fileName === 'index.html') shell.source = html;
          else this.emitFile({ type: 'asset', fileName, source: html });
        }
        for (const [fileName, { source }] of Object.entries(crawlerFiles())) {
          this.emitFile({ type: 'asset', fileName, source });
        }
      },
    },
  };
}
