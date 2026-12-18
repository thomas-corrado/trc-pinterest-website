export const dynamic = 'force-dynamic';

const prefix = '/holiday-2026';
const origin = 'https://under-the-tree-book-swap.minorhost129.chatgpt.site';
const incomingHeaders = ['authorization', 'x-host-key', 'origin', 'content-type', 'accept'];
const outgoingHeaders = ['content-type', 'content-security-policy', 'x-content-type-options', 'x-robots-tag', 'referrer-policy', 'permissions-policy'];

const fail = (status: number, error: string) => Response.json({ error }, { status, headers: { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow' } });

async function proxy(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  if (incoming.pathname !== prefix && !incoming.pathname.startsWith(prefix + '/')) return fail(404, 'Not found.');
  const target = new URL(origin);
  target.pathname = incoming.pathname;
  target.search = incoming.search;
  const headers = new Headers();
  for (const name of incomingHeaders) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }

  try {
    const opts: RequestInit = { method: request.method, headers, cache: 'no-store', redirect: 'manual' };
    if (request.method === 'POST') {
      if (Number(request.headers.get('content-length')) > 405000) return fail(413, 'That submission is too large.');
      const body = await request.arrayBuffer();
      if (body.byteLength > 405000) return fail(413, 'That submission is too large.');
      opts.body = body;
    }
    const upstream = await fetch(target, opts);
    if (upstream.status >= 300 && upstream.status < 400) return fail(502, 'The holiday swap is temporarily unavailable.');
    const responseHeaders = new Headers({ 'cache-control': 'private, no-store' });
    for (const name of outgoingHeaders) {
      const value = upstream.headers.get(name);
      if (value !== null) responseHeaders.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return fail(502, 'The holiday swap is temporarily unavailable.');
  }
}

export async function GET(request: Request) { return proxy(request); }
export async function POST(request: Request) { return proxy(request); }
