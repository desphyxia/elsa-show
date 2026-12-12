// The children's site on Cloudflare (wrangler.jsonc): the built site as static files, and the episodes' videos from
// R2 under /media/<key> (e.g. /media/episodes/ep04-2be775401e.mp4), with byte ranges so a player can seek and an
// Apple TV can play it over AirPlay. Every version of a video has its own name, so it may be cached for good.
interface Env {
  ASSETS: Fetcher;
  MEDIA: R2Bucket;
}

const PREFIX = '/media/';
/** Only the episodes' videos are served from the bucket, nothing else in it. */
const SERVED = /^episodes\/[a-z0-9-]+\.mp4$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith(PREFIX)) return env.ASSETS.fetch(request);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    const key = decodeURIComponent(url.pathname.slice(PREFIX.length));
    if (!SERVED.test(key)) return new Response('Not found', { status: 404 });

    const obj = request.method === 'HEAD' ? await env.MEDIA.head(key) : await env.MEDIA.get(key, { range: request.headers, onlyIf: request.headers });
    if (!obj) return new Response('Not found', { status: 404 });

    const headers = new Headers();
    obj.writeHttpMetadata(headers);
    headers.set('ETag', obj.httpEtag);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    if (request.method === 'HEAD') {
      headers.set('Content-Length', String(obj.size));
      return new Response(null, { headers });
    }
    // a get whose If-None-Match / If-Modified-Since held comes back without a body
    if (!('body' in obj)) return new Response(null, { status: 304, headers });

    const r = obj.range as { offset?: number; length?: number; suffix?: number } | undefined;
    if (r && request.headers.has('Range')) {
      const offset = r.suffix !== undefined ? obj.size - r.suffix : (r.offset ?? 0);
      const length = r.suffix !== undefined ? r.suffix : (r.length ?? obj.size - offset);
      headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${obj.size}`);
      headers.set('Content-Length', String(length));
      return new Response((obj as R2ObjectBody).body, { status: 206, headers });
    }
    headers.set('Content-Length', String(obj.size));
    return new Response((obj as R2ObjectBody).body, { headers });
  },
} satisfies ExportedHandler<Env>;
