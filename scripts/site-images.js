// Writes the public pages' responsive image variants (AVIF, WebP, JPEG at each width) to
// public/images/landing/: the full-bleed photos from public/images/<name>.jpg and the feature
// tabs' phone screenshots from public/images/showcase/. Needs ImageMagick 6.9.12+ or 7 with AVIF
// and WebP support. Run with `npm run images` after adding or replacing an image.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PHOTOS, SHOWCASE_SCREENS } from '../src/site/content.js';
import { photoSource, photoVariants } from '../src/site/parts/picture.js';

const root = path.resolve(import.meta.dirname, '..');
const QUALITY = { avif: '50', webp: '72', jpg: '78' };

for (const photo of [...Object.values(PHOTOS), ...SHOWCASE_SCREENS]) {
  const source = path.join(root, 'public', photoSource(photo));
  for (const { width, format, url } of photoVariants(photo)) {
    const target = path.join(root, 'public', url);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const args = [source, '-auto-orient', '-strip', '-resize', `${width}x>`, '-quality', QUALITY[format]];
    if (format === 'jpg') args.push('-interlace', 'Plane');
    execFileSync('convert', [...args, target]);
    console.log(`${url} ${(fs.statSync(target).size / 1024).toFixed(0)} KB`);
  }
}
