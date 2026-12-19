import { NextRequest, NextResponse } from 'next/server';
import { bridgeFetch, bridgeUnavailable, isSafeFileName, progenAccess, SAFE_HEADERS } from '@/lib/progen/bridge';
import { ownsFile } from '@/lib/progen/customer';

export const dynamic = 'force-dynamic';

const PASS_HEADERS = ['content-type', 'content-length', 'content-range', 'accept-ranges'];

/**
 * Chuyển tiếp file video/ảnh đã tạo từ Progen (có hỗ trợ Range để tua video).
 * Khách chỉ tải được file thuộc việc của chính họ.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  const access = await progenAccess(req);
  if ('denied' in access) return access.denied;
  const { name } = await params;
  if (!isSafeFileName(name)) {
    return NextResponse.json({ ok: false, code: 'BAD_NAME' }, { status: 400 });
  }
  if (!access.isAdmin && !(await ownsFile(access.userId, name))) {
    return NextResponse.json({ ok: false, code: 'NOT_FOUND', message: 'Không tìm thấy file' }, { status: 404, headers: SAFE_HEADERS });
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
    for (const [k, v] of Object.entries(SAFE_HEADERS)) headers.set(k, v);
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ ok: false, code: 'BRIDGE_UNREACHABLE' }, { status: 502 });
  }
}
