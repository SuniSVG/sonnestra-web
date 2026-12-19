import { NextRequest, NextResponse } from 'next/server';
import { progenAccess } from '@/lib/progen/bridge';
import { UPLOAD_EXTS } from '@/lib/progen/validate';
import { mintUploadUrl } from '@/lib/progen/upload';

export const dynamic = 'force-dynamic';

/** Cấp link tải lên có hạn cho một file. Khách đã đăng nhập hoặc admin. */
export async function POST(req: NextRequest) {
  const access = await progenAccess(req);
  if ('denied' in access) return access.denied;
  let ext = '';
  try {
    const body = (await req.json()) as { ext?: unknown };
    ext = typeof body.ext === 'string' ? body.ext.toLowerCase() : '';
  } catch {
    return NextResponse.json({ ok: false, code: 'BAD_JSON', message: 'Dữ liệu không phải JSON' }, { status: 400 });
  }
  if (!(UPLOAD_EXTS as readonly string[]).includes(ext)) {
    return NextResponse.json({ ok: false, code: 'UNSUPPORTED_TYPE', message: 'Chỉ nhận ảnh hoặc video' }, { status: 415 });
  }
  const url = mintUploadUrl(ext);
  if (!url) {
    return NextResponse.json({ ok: false, code: 'BRIDGE_NOT_CONFIGURED', message: 'Chưa cấu hình PROGEN_BRIDGE_URL/TOKEN' }, { status: 503 });
  }
  return NextResponse.json({ ok: true, url });
}
