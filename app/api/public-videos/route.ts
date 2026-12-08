import { NextRequest, NextResponse } from 'next/server';
import { getServerAuthUser } from '@/lib/supabase/server';
import { listPublicVideos, logSearch } from '@/lib/public-videos/db';
import { listQuerySchema } from '@/lib/public-videos/contract';
import { checkRateLimit } from '@/lib/rate-limit';

/**
 * Danh sách video công khai. Ai cũng xem được.
 *  - sort: for-you (dành cho bạn / thịnh hành với khách), new, views, likes
 *  - q: từ khóa tìm kiếm (không phân biệt dấu)
 *  - offset: vị trí trang, 24 video mỗi trang
 * Người đã đăng nhập: kết quả cá nhân hóa theo lịch sử xem, thích, bình luận và tìm kiếm của họ,
 * và từ khóa tìm kiếm được ghi lại (giới hạn tần suất, không ghi trùng).
 * Không cache chung: kết quả khác nhau theo từng người.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = listQuerySchema.safeParse({
    sort: sp.get('sort') ?? undefined,
    q: sp.get('q') ?? undefined,
    offset: sp.get('offset') ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Tham số tìm kiếm không hợp lệ' } }, { status: 400 });
  }
  const { sort, q, offset } = parsed.data;

  try {
    const viewer = await getServerAuthUser(req);

    // Ghi lịch sử tìm kiếm: lỗi ở đây không được làm hỏng kết quả tìm kiếm
    if (viewer && q.length >= 2) {
      const limit = checkRateLimit(`pv-search:${viewer.id}`, 30, 60_000);
      if (limit.success) {
        logSearch(viewer.id, q).catch((err: unknown) =>
          console.error('[api/public-videos search log]', err instanceof Error ? err.message : err)
        );
      }
    }

    const result = await listPublicVideos({ userId: viewer?.id ?? null, sort, q, offset });
    return NextResponse.json(
      { ...result, sort, q },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi tải danh sách video';
    console.error('[api/public-videos GET]', message);
    return NextResponse.json({ error: { code: 'PUBLIC_VIDEOS_FAILED', message: 'Không tải được danh sách video' } }, { status: 500 });
  }
}
