// Writes vercel.json from src/site/pages.js. Run with `npm run vercel-config` after changing
// the public pages. A test fails while vercel.json is out of date.
import fs from 'node:fs';
import path from 'node:path';
import { vercelJson } from '../src/site/vercelConfig.js';

const root = path.resolve(import.meta.dirname, '..');
fs.writeFileSync(path.join(root, 'vercel.json'), vercelJson());
console.log('Wrote vercel.json');
