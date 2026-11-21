import { cookies } from 'next/headers';
import { SESSION_COOKIE } from '../../../lib/session';
import { backendUrl } from '../../../lib/site';

async function handle(request: Request, { params }: { params: Promise<{ entry?: string[] }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return Response.json({ error: 'Sign in to manage the website' }, { status: 401 });
  const entry = (await params).entry ?? [];
  if (entry.length !== (request.method === 'GET' ? 0 : 2) || entry.some(part => !/^[a-zA-Z0-9_-]+$/.test(part))) {
    return Response.json({ error: 'Invalid site entry' }, { status: 400 });
  }
  const fetchSite = request.headers.get('sec-fetch-site');
  if (request.method !== 'GET' && fetchSite && !['same-origin', 'none'].includes(fetchSite)) {
    return Response.json({ error: 'Cross-site changes are forbidden' }, { status: 403 });
  }
  if (request.method === 'PUT' && request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return Response.json({ error: 'Send JSON content' }, { status: 415 });
  }
  try {
    const response = await fetch(backendUrl('/site/admin' + (entry.length ? '/' + entry.join('/') : '')), {
      method: request.method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: request.method === 'PUT' ? await request.text() : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    return new Response(response.body, {
      status: response.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json({ error: 'Website content service is unavailable' }, { status: 503 });
  }
}

export { handle as GET, handle as PUT, handle as DELETE };
