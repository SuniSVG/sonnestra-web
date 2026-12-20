import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { uuidSchema } from '@/lib/public-videos/contract';
import { settleTranslation, translateSettleSchema, TranslationError } from '@/lib/translation/service';

/** Đóng tác vụ dịch: status 'done' (dịch xong) hoặc 'failed' (lỗi, dừng; token được hoàn). Chỉ chủ tác vụ mới đóng được. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: { code: 'INVALID_ID', message: 'Mã tác vụ không hợp lệ.' } }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_JSON', message: 'Dữ liệu gửi lên không hợp lệ.' } }, { status: 400 });
  }
  const parsed = translateSettleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' } }, { status: 400 });
  }

  try {
    const result = await settleTranslation(auth.user.id, id, parsed.data.status, parsed.data.error);
    return NextResponse.json(result);
  } catch (err: unknown) {
    if (err instanceof TranslationError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    console.error('[api/translations PATCH]', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: { code: 'TRANSLATION_FAILED', message: 'Không đóng được tác vụ dịch.' } }, { status: 500 });
  }
}
