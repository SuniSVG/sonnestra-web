import { NextRequest, NextResponse } from 'next/server';
import { requireServerAdmin, getSupabaseAdmin } from '@/lib/supabase/server';
import { PUBLIC_VIDEO_THUMB_BUCKET, uuidSchema } from '@/lib/public-videos/contract';
import { setVideoThumbnail } from '@/lib/public-videos/db';

/** Ảnh bìa tối đa 2 MB (khớp giới hạn của bucket trong migration 037). */
const MAX_THUMB_BYTES = 2 * 1024 * 1024;

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/**
 * Lưu ảnh bìa JPEG cho một video công khai. Chỉ admin.
 * Body: file JPEG thô (Content-Type: image/jpeg). Tham số ?duration=<giây> (tùy chọn) để lưu luôn thời lượng.
 * Mỗi lần lưu dùng tên file mới (có dấu thời gian) để CDN và Google không giữ ảnh cũ.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireServerAdmin(req);
  if ('response' in auth) return auth.response;

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return fail(400, 'INVALID_INPUT', 'Mã video không hợp lệ.');

  const durationRaw = req.nextUrl.searchParams.get('duration');
  let duration: number | null = null;
  if (durationRaw !== null) {
    const n = Number(durationRaw);
    if (!Number.isFinite(n) || n < 0 || n > 86400) return fail(400, 'INVALID_INPUT', 'Thời lượng không hợp lệ.');
    duration = Math.round(n);
  }

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_THUMB_BYTES) return fail(400, 'INVALID_INPUT', 'Ảnh bìa phải từ 1 byte đến 2 MB.');
  // Chữ ký JPEG: FF D8 FF
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return fail(400, 'INVALID_INPUT', 'Ảnh bìa phải là JPEG.');

  const admin = getSupabaseAdmin();
  const { data: current, error: readErr } = await admin
    .from('public_videos')
    .select('id, thumbnail_path')
    .eq('id', id)
    .maybeSingle();
  if (readErr) return fail(500, 'READ_FAILED', 'Không đọc được video.');
  if (!current) return fail(404, 'NOT_FOUND', 'Không tìm thấy video.');

  const path = `${id}-${Date.now()}.jpg`;
  const { error: upErr } = await admin.storage
    .from(PUBLIC_VIDEO_THUMB_BUCKET)
    .upload(path, bytes, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  if (upErr) {
    console.error('[admin/thumbnail] tải ảnh lỗi:', upErr.message);
    return fail(500, 'UPLOAD_FAILED', 'Không lưu được ảnh bìa. Đã chạy migration 037 chưa?');
  }

  try {
    await setVideoThumbnail(id, path, duration);
  } catch (err: unknown) {
    console.error('[admin/thumbnail] ghi DB lỗi:', err instanceof Error ? err.message : err);
    await admin.storage.from(PUBLIC_VIDEO_THUMB_BUCKET).remove([path]);
    return fail(500, 'WRITE_FAILED', 'Không lưu được ảnh bìa vào video.');
  }

  // Xóa ảnh cũ, lỗi cũng không sao (chỉ còn file thừa)
  const old = (current as { thumbnail_path: string | null }).thumbnail_path;
  if (old && old !== path) {
    await admin.storage.from(PUBLIC_VIDEO_THUMB_BUCKET).remove([old]).catch(() => undefined);
  }

  return NextResponse.json({ ok: true, thumbnailPath: path });
}
