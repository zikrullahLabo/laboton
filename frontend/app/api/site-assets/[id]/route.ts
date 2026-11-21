import { backendUrl } from '../../../lib/site';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,190}$/.test(id)) return new Response(null, { status: 404 });
  try {
    const response = await fetch(backendUrl('/site/asset/' + id), { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!response.ok) return new Response(null, { status: response.status });
    const type = response.headers.get('content-type') ?? '';
    if (!/^image\/(jpeg|png|webp|gif)$/.test(type)) return new Response(null, { status: 502 });
    return new Response(response.body, { headers: {
      'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff',
    } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
