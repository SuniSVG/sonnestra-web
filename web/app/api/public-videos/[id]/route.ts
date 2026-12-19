import { NextRequest, NextResponse } from 'next/server';
import { getServerAuthUser } from '@/lib/supabase/server';
import { getPublicVideo, listComments } from '@/lib/public-videos/db';
import { uuidSchema } from '@/lib/public-videos/contract';

/** Chi tiết một video kèm bình luận. Công khai, không cần đăng nhập. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: { code: 'INVALID_ID', message: 'Mã video không hợp lệ' } }, { status: 400 });
  }
  try {
    const viewer = await getServerAuthUser(req);
    const video = await getPublicVideo(id, viewer?.id ?? null);
    if (!video) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy video' } }, { status: 404 });
    }
    const comments = await listComments(id, viewer?.id ?? null);
    return NextResponse.json({ video, comments, signedIn: !!viewer }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi tải video';
    console.error('[api/public-videos/[id] GET]', message);
    return NextResponse.json({ error: { code: 'PUBLIC_VIDEO_FAILED', message: 'Không tải được video' } }, { status: 500 });
  }
}
