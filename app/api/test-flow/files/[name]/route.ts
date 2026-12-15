import { NextRequest, NextResponse } from 'next/server';
import { bridgeFetch, bridgeUnavailable, guardFlowTest, isSafeFileName } from '@/lib/test-flow/bridge';

export const dynamic = 'force-dynamic';

const PASS_HEADERS = ['content-type', 'content-length', 'content-range', 'accept-ranges'];

/** Chuyển tiếp file video/ảnh đã tải về từ sonnestra-mcp (có hỗ trợ Range để tua video). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  const denied = await guardFlowTest(req);
  if (denied) return denied;
  const { name } = await params;
  if (!isSafeFileName(name)) {
    return NextResponse.json({ ok: false, code: 'BAD_NAME' }, { status: 400 });
  }
  const range = req.headers.get('range');
  try {
    const upstream = await bridgeFetch(`/files/${encodeURIComponent(name)}`, {
      headers: range ? { range } : {},
    });
    if (!upstream) return bridgeUnavailable();
    const headers = new Headers();
    for (const h of PASS_HEADERS) {
      const v = upstream.headers.get(h);
      if (v) headers.set(h, v);
    }
    headers.set('cache-control', 'private, no-store');
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ ok: false, code: 'BRIDGE_UNREACHABLE' }, { status: 502 });
  }
}
