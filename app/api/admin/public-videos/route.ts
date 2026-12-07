import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireServerAdmin, getSupabaseAdmin } from '@/lib/supabase/server';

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
  const { key, title, description } = parsed.data;

  const { data, error } = await getSupabaseAdmin()
    .from('public_videos')
    .insert({ title, description, storage_key: key, published: true, created_by: auth.user.id })
    .select('id, title, description, storage_key, created_at')
    .single();
  if (error) {
    console.error('[admin/public-videos] ghi lỗi:', error.message);
    return NextResponse.json({ error: { code: 'WRITE_FAILED', message: 'Không lưu được thông tin video.' } }, { status: 500 });
  }
  return NextResponse.json({ video: data });
}
