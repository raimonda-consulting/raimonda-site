/**
 * Runs for every request. On *.pages.dev (test/preview URLs) it tells search
 * engines not to index, so the test site never competes with the real domain.
 */
export const onRequest: PagesFunction = async ({ request, next }) => {
  const res = await next();
  if (new URL(request.url).hostname.endsWith('.pages.dev')) {
    const r = new Response(res.body, res);
    r.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return r;
  }
  return res;
};
