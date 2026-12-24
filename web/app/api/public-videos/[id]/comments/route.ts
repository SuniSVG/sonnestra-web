import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { addComment, videoIsPublished } from '@/lib/public-videos/db';
import { commentBodySchema, uuidSchema } from '@/lib/public-videos/contract';
import { checkRateLimit } from '@/lib/rate-limit';

const COMMENT_LIMIT = 10;
const COMMENT_WINDOW_MS = 60_000;

/** Gửi bình luận. Cần đăng nhập. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: { code: 'INVALID_ID', message: 'Mã video không hợp lệ' } }, { status: 400 });
  }

  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;

  const limit = checkRateLimit(`pv-comment:${auth.user.id}`, COMMENT_LIMIT, COMMENT_WINDOW_MS);
  if (!limit.success) {
    return NextResponse.json({ error: { code: 'RATE_LIMITED', message: 'Bạn bình luận quá nhanh, thử lại sau ít phút' } }, { status: 429 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_JSON', message: 'Dữ liệu gửi lên không hợp lệ' } }, { status: 400 });
  }
  const parsed = commentBodySchema.safeParse(json);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Bình luận không hợp lệ';
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message } }, { status: 400 });
  }

  try {
    if (!(await videoIsPublished(id))) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy video' } }, { status: 404 });
    }
    await addComment(id, auth.user.id, parsed.data.body);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error: unknown) {
    console.error('[api/public-videos comments POST]', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: { code: 'COMMENT_FAILED', message: 'Không gửi được bình luận' } }, { status: 500 });
  }
}
