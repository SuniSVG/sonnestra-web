import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { addLike, getPublicVideo, removeLike, videoIsPublished } from '@/lib/public-videos/db';
import { uuidSchema } from '@/lib/public-videos/contract';
import { checkRateLimit } from '@/lib/rate-limit';

const LIKE_LIMIT = 60;
const LIKE_WINDOW_MS = 60_000;

type Ctx = { params: Promise<{ id: string }> };

function badId() {
  return NextResponse.json({ error: { code: 'INVALID_ID', message: 'Mã video không hợp lệ' } }, { status: 400 });
}

/** Thích video. Cần đăng nhập. */
export async function POST(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return badId();

  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;

  const limit = checkRateLimit(`pv-like:${auth.user.id}`, LIKE_LIMIT, LIKE_WINDOW_MS);
  if (!limit.success) {
    return NextResponse.json({ error: { code: 'RATE_LIMITED', message: 'Bạn thao tác quá nhanh, thử lại sau ít phút' } }, { status: 429 });
  }

  try {
    if (!(await videoIsPublished(id))) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy video' } }, { status: 404 });
    }
    await addLike(id, auth.user.id);
    const video = await getPublicVideo(id, auth.user.id);
    return NextResponse.json({ liked: true, likeCount: video?.likeCount ?? null });
  } catch (error: unknown) {
    console.error('[api/public-videos like POST]', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: { code: 'LIKE_FAILED', message: 'Không thích được video' } }, { status: 500 });
  }
}

/** Bỏ thích. Cần đăng nhập. */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return badId();

  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;

  const limit = checkRateLimit(`pv-like:${auth.user.id}`, LIKE_LIMIT, LIKE_WINDOW_MS);
  if (!limit.success) {
    return NextResponse.json({ error: { code: 'RATE_LIMITED', message: 'Bạn thao tác quá nhanh, thử lại sau ít phút' } }, { status: 429 });
  }

  try {
    await removeLike(id, auth.user.id);
    const video = await getPublicVideo(id, auth.user.id);
    return NextResponse.json({ liked: false, likeCount: video?.likeCount ?? null });
  } catch (error: unknown) {
    console.error('[api/public-videos like DELETE]', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: { code: 'UNLIKE_FAILED', message: 'Không bỏ thích được video' } }, { status: 500 });
  }
}
