import { NextRequest, NextResponse } from 'next/server';
import { getServerAuthUser } from '@/lib/supabase/server';
import { listPublicVideos } from '@/lib/public-videos/db';

/**
 * Danh sách video công khai. Ai cũng xem được; nếu có đăng nhập thì kèm cờ liked.
 * Không cache chung: cờ liked khác nhau theo từng người.
 */
export async function GET(req: NextRequest) {
  try {
    const viewer = await getServerAuthUser(req);
    const videos = await listPublicVideos(viewer?.id ?? null);
    return NextResponse.json({ videos }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi tải danh sách video';
    console.error('[api/public-videos GET]', message);
    return NextResponse.json({ error: { code: 'PUBLIC_VIDEOS_FAILED', message: 'Không tải được danh sách video' } }, { status: 500 });
  }
}
