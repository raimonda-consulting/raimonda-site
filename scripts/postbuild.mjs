/**
 * Post-build for Cloudflare Pages:
 *  1. Flattens  about/index.html -> about.html  so /about is served without a trailing-slash redirect.
 *  2. Moves the prerendered 404 page to /404.html (Pages serves it, with status 404, for unknown URLs).
 *  3. Generates sitemap.xml from prerendered-routes.json.
 */
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist/raimonda-site');
const out = join(dist, 'browser');
const SITE_URL = 'https://raimondaconsulting.com';

// 1 + 2: flatten nested index.html files (deepest first).
const nested = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      walk(p);
      if (existsSync(join(p, 'index.html'))) nested.push(p);
    }
  }
})(out);

for (const dir of nested) {
  renameSync(join(dir, 'index.html'), `${dir}.html`);
  if (readdirSync(dir).length === 0) rmSync(dir, { recursive: true });
}
// Client-only fallback is not needed: 404.html handles unknown URLs.
rmSync(join(out, 'index.csr.html'), { force: true });

// 3: sitemap.xml
const routes = Object.keys(JSON.parse(readFileSync(join(dist, 'prerendered-routes.json'), 'utf8')).routes)
  .filter((r) => r !== '/404');
const today = new Date().toISOString().slice(0, 10);
const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  routes
    .map((r) => `  <url><loc>${SITE_URL}${r === '/' ? '/' : r}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n') +
  '\n</urlset>\n';
writeFileSync(join(out, 'sitemap.xml'), xml);

console.log(`postbuild: flattened ${nested.length} pages, sitemap with ${routes.length} URLs.`);
