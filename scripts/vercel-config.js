// Writes vercel.json from src/site/ (config.js, pages.js, securityHeaders.js) and index.html.
// Run with `npm run vercel-config` after changing the API addresses, the public pages, the
// security headers or index.html's inline script. A test fails while vercel.json is out of date.
import fs from 'node:fs';
import path from 'node:path';
import { vercelJson } from '../src/site/vercelConfig.js';

const root = path.resolve(import.meta.dirname, '..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
fs.writeFileSync(path.join(root, 'vercel.json'), vercelJson({ indexHtml }));
console.log('Wrote vercel.json');
