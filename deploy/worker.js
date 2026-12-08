export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const res = await env.ASSETS.fetch(request);

    // SPA fallback: unknown navigation routes serve the app shell
    if (
      res.status === 404 &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      (request.headers.get('accept') || '').includes('text/html')
    ) {
      return env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
    }

    return res;
  },
};
