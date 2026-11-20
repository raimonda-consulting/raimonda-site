/**
 * Downloads the images and icons from the current live site into public/.
 * Run once, on a machine that can reach raimondaconsulting.com:
 *
 *    npm run fetch-assets
 *
 * Re-running is safe (existing files are skipped unless --force is passed).
 */
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE = process.env.SOURCE_SITE ?? 'https://raimondaconsulting.com';
const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const force = process.argv.includes('--force');

/** remote path on the old (Lovable) site -> local path in public/ */
const FILES = {
  '/assets/hero-bg-DvLOo0nF.jpg': 'images/hero-bg.jpg',
  '/assets/portrait-CCO1vRzZ.jpg': 'images/portrait.jpg',
  '/assets/separator-interior-en-GRPjW.jpg': 'images/separator-interior.jpg',
  '/assets/separator-light-B4PjAZcc.jpg': 'images/separator-light.jpg',
  '/assets/service-family-Do0nRqNV.jpg': 'images/service-family.jpg',
  '/assets/service-crisis-D8Zi9qeu.jpg': 'images/service-crisis.jpg',
  '/assets/service-decisions-Cb1AXV10.jpg': 'images/service-decisions.jpg',
  '/assets/service-emigration-CttOae-R.jpg': 'images/service-emigration.jpg',
  '/assets/service-career-CmB6rf7H.jpg': 'images/service-career.jpg',
  '/assets/service-choice-CIoZrduS.jpg': 'images/service-choice.jpg',
  '/assets/blog-1-DWVT7vEy.jpg': 'images/blog-1.jpg',
  '/assets/blog-2-D4g5hHqG.jpg': 'images/blog-2.jpg',
  '/assets/blog-3-BK8wqGd2.jpg': 'images/blog-3.jpg',
  '/assets/blog-4-Sa8gBnmn.jpg': 'images/blog-4.jpg',
  '/assets/blog-5-DEYAmPy9.jpg': 'images/blog-5.jpg',
  '/favicon.ico': 'favicon.ico',
  '/favicon-16x16.png': 'favicon-16x16.png',
  '/favicon-32x32.png': 'favicon-32x32.png',
  '/apple-touch-icon.png': 'apple-touch-icon.png',
  '/android-chrome-192x192.png': 'android-chrome-192x192.png',
  '/android-chrome-512x512.png': 'android-chrome-512x512.png',
};

let ok = 0, skipped = 0, failed = 0;
for (const [remote, local] of Object.entries(FILES)) {
  const dest = join(pub, local);
  if (existsSync(dest) && !force) { skipped++; continue; }
  try {
    const res = await fetch(SOURCE + remote);
    const type = res.headers.get('content-type') ?? '';
    if (!res.ok || type.includes('text/html')) throw new Error(`${res.status} ${type}`);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
    console.log('✔', local);
    ok++;
  } catch (e) {
    console.error('✖', local, '-', e.message);
    failed++;
  }
}

// Social preview image (og:image). Replace with a dedicated 1200x630 image if you have one.
const og = join(pub, 'images/og-image.jpg');
if ((!existsSync(og) || force) && existsSync(join(pub, 'images/hero-bg.jpg'))) {
  copyFileSync(join(pub, 'images/hero-bg.jpg'), og);
}

console.log(`\nDone: ${ok} downloaded, ${skipped} already present, ${failed} failed.`);
if (failed) process.exitCode = 1;
