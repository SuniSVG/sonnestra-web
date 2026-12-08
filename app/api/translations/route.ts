import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { debitTranslation, translateDebitSchema, TranslationError } from '@/lib/translation/service';

/**
 * Bắt đầu một tác vụ dịch video: kiểm tra đầu vào, trừ token theo 0.05 token/giây, tạo tác vụ "running".
 * Trình duyệt phải gọi PATCH /api/translations/[id] khi xong hoặc khi dừng/thất bại.
 */
export async function POST(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;

  const limit = checkRateLimit(`translate:${auth.user.id}`, 10, 60_000);
  if (!limit.success) {
    return NextResponse.json({ error: { code: 'RATE_LIMITED', message: 'Bạn thao tác quá nhanh, thử lại sau ít phút.' } }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_JSON', message: 'Dữ liệu gửi lên không hợp lệ.' } }, { status: 400 });
  }
  const parsed = translateDebitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' } }, { status: 400 });
  }

  try {
    const result = await debitTranslation(auth.user.id, parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (err: unknown) {
    if (err instanceof TranslationError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    console.error('[api/translations POST]', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: { code: 'TRANSLATION_FAILED', message: 'Không tạo được tác vụ dịch video.' } }, { status: 500 });
  }
}
