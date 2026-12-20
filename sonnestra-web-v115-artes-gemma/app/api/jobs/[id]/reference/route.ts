import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireServerUser, getSupabaseAdmin } from '@/lib/supabase/server';
import { getJobById } from '@/lib/db';
import { generateMediaUrl } from '@/lib/storage';
import { REFERENCE_BUCKET } from '@/lib/validations/api';

/**
 * Lấy ảnh kết quả của một job và lưu vào bucket ảnh tham chiếu, hoàn toàn phía server.
 * Trình duyệt không tải trực tiếp từ media server (tránh lỗi CORS khi theo redirect).
 */
const MAX_BYTES = 10 * 1024 * 1024;
const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireServerUser(req);
  if ('response' in authResult) return authResult.response;
  const { user } = authResult;

  const { id } = await params;
  const job = await getJobById(id);
  if (!job || (job.user_id !== user.id && user.role !== 'admin') || job.status !== 'done' || !job.output_key) {
    return NextResponse.json({ error: { code: 'NOT_READY', message: 'Ảnh chưa sẵn sàng' } }, { status: 409 });
  }

  const upstream = await fetch(generateMediaUrl(job.output_key));
  if (!upstream.ok) {
    return NextResponse.json({ error: { code: 'FETCH_FAILED', message: 'Không đọc được ảnh kết quả' } }, { status: 502 });
  }
  const mime = (upstream.headers.get('content-type') || '').split(';')[0].trim();
  const bytes = Buffer.from(await upstream.arrayBuffer());
  if (!EXT[mime] || bytes.length > MAX_BYTES) {
    return NextResponse.json({ error: { code: 'INVALID_IMAGE', message: 'Ảnh kết quả không hợp lệ' } }, { status: 422 });
  }

  const path = `${user.id}/${crypto.randomUUID()}.${EXT[mime]}`;
  const admin = getSupabaseAdmin();
  const { error } = await admin.storage.from(REFERENCE_BUCKET).upload(path, bytes, { contentType: mime });
  if (error) {
    console.error('[jobs/reference] upload lỗi:', error.message);
    return NextResponse.json({ error: { code: 'UPLOAD_FAILED', message: 'Không lưu được ảnh mẫu' } }, { status: 500 });
  }
  return NextResponse.json({ path });
}
