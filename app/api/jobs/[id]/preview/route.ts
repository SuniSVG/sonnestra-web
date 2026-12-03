import { NextRequest, NextResponse } from 'next/server';
import { getJobById } from '@/lib/db';
import { generateMediaUrl } from '@/lib/storage';
import { requireServerUser } from '@/lib/supabase/server';
import { previewKeyOf } from '@/lib/jobs/preview';

/**
 * Ảnh xem trước (khung đầu) của job video. Chỉ chủ job (hoặc admin) xem được.
 * Chuyển hướng tới link có chữ ký trên media server, giống /api/videos/[id].
 * Ảnh xem trước có sẵn khi job đang chạy, nên không yêu cầu job phải xong.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireServerUser(req);
    if ('response' in authResult) return authResult.response;
    const { user } = authResult;

    const { id } = await params;
    const job = await getJobById(id);

    if (!job || (job.user_id !== user.id && user.role !== 'admin')) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Không tìm thấy ảnh xem trước' } },
        { status: 404 }
      );
    }

    const key = previewKeyOf(job);
    if (!key) {
      return NextResponse.json(
        { error: { code: 'NOT_READY', message: 'Chưa có ảnh xem trước' } },
        { status: 404 }
      );
    }

    const res = NextResponse.redirect(generateMediaUrl(key), 302);
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  } catch (error) {
    console.error('[jobs/preview] lỗi:', error);
    return NextResponse.json(
      { error: { code: 'PREVIEW_FAILED', message: 'Lỗi phục vụ ảnh xem trước' } },
      { status: 500 }
    );
  }
}
