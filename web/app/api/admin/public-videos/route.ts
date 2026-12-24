import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireServerAdmin, getSupabaseAdmin } from '@/lib/supabase/server';
import { env } from '@/lib/env';
import { buildPublicVideoUrl } from '@/lib/public-videos/contract';

const publishSchema = z.object({
  key: z.string().regex(/^[0-9a-f-]{36}\.mp4$/, 'Mã file không hợp lệ.'),
  title: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().min(1, 'Nhập tên video.').max(200, 'Tên video tối đa 200 ký tự.')),
  description: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().max(2000, 'Mô tả tối đa 2000 ký tự.')),
  durationSeconds: z.number().int().min(0).max(86400).nullable().optional(),
});

/** Đăng video công khai sau khi file đã lên VPS. Chỉ admin. */
export async function POST(req: NextRequest) {
  const auth = await requireServerAdmin(req);
  if ('response' in auth) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Dữ liệu không đúng định dạng.' } }, { status: 400 });
  }
  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' } }, { status: 400 });
  }
  const { key, title, description, durationSeconds } = parsed.data;

  const { data, error } = await getSupabaseAdmin()
    .from('public_videos')
    .insert({
      title,
      description,
      storage_key: key,
      duration_seconds: durationSeconds ?? null,
      published: true,
      created_by: auth.user.id,
    })
    .select('id, title, description, storage_key, created_at')
    .single();
  if (error) {
    console.error('[admin/public-videos] ghi lỗi:', error.message);
    return NextResponse.json({ error: { code: 'WRITE_FAILED', message: 'Không lưu được thông tin video.' } }, { status: 500 });
  }
  return NextResponse.json({ video: data });
}

/**
 * Video đã đăng nhưng chưa có ảnh bìa (video cũ trước migration 037). Chỉ admin.
 * Trang admin dùng danh sách này để tạo ảnh bìa hàng loạt từ chính file video trên VPS.
 */
export async function GET(req: NextRequest) {
  const auth = await requireServerAdmin(req);
  if ('response' in auth) return auth.response;

  const { data, error } = await getSupabaseAdmin()
    .from('public_videos')
    .select('id, title, storage_key, duration_seconds')
    .eq('published', true)
    .is('thumbnail_path', null)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) {
    console.error('[admin/public-videos] đọc lỗi:', error.message);
    return NextResponse.json({ error: { code: 'READ_FAILED', message: 'Không tải được danh sách video.' } }, { status: 500 });
  }
  const videos = ((data ?? []) as Array<{ id: string; title: string; storage_key: string; duration_seconds: number | null }>).map((r) => ({
    id: r.id,
    title: r.title,
    url: buildPublicVideoUrl(r.storage_key, env.MEDIA_BASE_URL),
    durationSeconds: r.duration_seconds,
  }));
  return NextResponse.json({ videos });
}
