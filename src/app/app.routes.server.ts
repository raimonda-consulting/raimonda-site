import { RenderMode, ServerRoute } from '@angular/ssr';
import { ARTICLES } from './content/articles';

/**
 * Every route is prerendered to static HTML at build time (outputMode: "static").
 * Cloudflare Pages serves the files; no Node server runs in production.
 */
export const serverRoutes: ServerRoute[] = [
  {
    path: 'blog/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => ARTICLES.map((a) => ({ slug: a.slug })),
  },
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'about', renderMode: RenderMode.Prerender },
  { path: 'services', renderMode: RenderMode.Prerender },
  { path: 'online', renderMode: RenderMode.Prerender },
  { path: 'blog', renderMode: RenderMode.Prerender },
  { path: 'contact', renderMode: RenderMode.Prerender },
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: '404', renderMode: RenderMode.Prerender },
  // Unknown URLs: Cloudflare serves the prerendered 404.html (see scripts/postbuild.mjs).
  { path: '**', renderMode: RenderMode.Client },
];
