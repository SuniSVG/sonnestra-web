import { NextRequest, NextResponse } from 'next/server';
import { getJobById } from '@/lib/db';
import { generateMediaUrl } from '@/lib/storage';
import { requireServerUser } from '@/lib/supabase/server';

/**
 * Trả về link tải/xem video có chữ ký (hết hạn 10 phút) trên media server VPS.
 * Mọi truy cập đều cần đăng nhập. Không đọc đĩa, không có video mẫu dự phòng.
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

    // Trả cùng một lỗi cho "không tồn tại" và "không phải của bạn"
    if (!job || (job.user_id !== user.id && user.role !== 'admin')) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Không tìm thấy video này' } },
        { status: 404 }
      );
    }

    // ?variant=fast: bản tăng tốc x1.25 (chế độ hành động). Mặc định: bản thường.
    const fast = req.nextUrl.searchParams.get('variant') === 'fast';
    const key = fast ? job.fast_output_key : job.output_key;

    if (job.status !== 'done' || !key) {
      return NextResponse.json(
        { error: { code: 'NOT_READY', message: 'Video chưa sẵn sàng' } },
        { status: 409 }
      );
    }

    return NextResponse.redirect(generateMediaUrl(key), 302);
  } catch (error) {
    console.error('[videos] lỗi:', error);
    return NextResponse.json(
      { error: { code: 'VIDEO_FAILED', message: 'Lỗi phục vụ video' } },
      { status: 500 }
    );
  }
}
