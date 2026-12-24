import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { requireServerUser, getSupabaseAdmin } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { REFERENCE_BUCKET } from '@/lib/validations/api';
import { REFERENCE_MAX_PER_UPLOAD } from '@/lib/reference-limits';

/**
 * Cấp signed upload URL cho ảnh tham chiếu. Trình duyệt tải thẳng lên Supabase Storage,
 * không đi qua Netlify function (tránh giới hạn kích thước body).
 */

const MAX_FILES = REFERENCE_MAX_PER_UPLOAD;
const MAX_BYTES = 10 * 1024 * 1024;
const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

const bodySchema = z.object({
  files: z
    .array(
      z.object({
        mime: z.enum(['image/png', 'image/jpeg', 'image/webp']),
        size: z.number().int().positive().max(MAX_BYTES, 'Ảnh vượt quá 10MB'),
      })
    )
    .min(1)
    .max(MAX_FILES),
});

export async function POST(req: NextRequest) {
  const authResult = await requireServerUser(req);
  if ('response' in authResult) return authResult.response;
  const { user } = authResult;

  const rate = checkRateLimit(`upload:${user.id}`, 20, 60 * 1000);
  if (!rate.success) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Bạn tải ảnh quá nhanh. Vui lòng đợi một chút.' } },
      { status: 429 }
    );
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ';
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: issue } }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const uploads: Array<{ path: string; token: string }> = [];
  for (const f of parsed.data.files) {
    // Tên file do server sinh, luôn nằm trong thư mục của người dùng
    const path = `${user.id}/${crypto.randomUUID()}.${EXT[f.mime]}`;
    const { data, error } = await admin.storage.from(REFERENCE_BUCKET).createSignedUploadUrl(path);
    if (error || !data) {
      console.error('[uploads/reference] không tạo được signed URL:', error?.message);
      return NextResponse.json(
        { error: { code: 'UPLOAD_PREP_FAILED', message: 'Không chuẩn bị được việc tải ảnh lên. Vui lòng thử lại.' } },
        { status: 500 }
      );
    }
    uploads.push({ path: data.path, token: data.token });
  }

  return NextResponse.json({ uploads });
}
