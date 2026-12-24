import { NextRequest, NextResponse } from 'next/server';
import { getJobById } from '@/lib/db';
import { requireServerUser } from '@/lib/supabase/server';
import { queueInfoFor } from '@/lib/jobs/queue-info';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireServerUser(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user } = authResult;

    const { id } = await params;
    const job = await getJobById(id);

    if (!job) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Không tìm thấy tác vụ video này' } },
        { status: 404 }
      );
    }

    // Kiểm tra quyền sở hữu tệp (chỉ chính chủ hoặc admin)
    if (job.user_id !== user.id && user.role !== 'admin') {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Bạn không có quyền truy cập tác vụ này' } },
        { status: 403 }
      );
    }

    // Đường dẫn tới route video (route này chuyển hướng sang link có chữ ký trên VPS)
    let downloadUrl: string | null = null;
    let fastDownloadUrl: string | null = null;
    if (job.status === 'done' && job.kind !== 'script') {
      downloadUrl = `/api/videos/${job.id}`;
      // Bản tăng tốc x1.25 chỉ có khi bật chế độ hành động
      if (job.fast_output_key) fastDownloadUrl = `/api/videos/${job.id}?variant=fast`;
    }

    // Vị trí chờ, chỉ có khi job đang queued (để giao diện báo còn bao nhiêu job phía trước)
    const queue = await queueInfoFor(job);

    return NextResponse.json({
      success: true,
      job,
      downloadUrl,
      fastDownloadUrl,
      queue,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi khi lấy thông tin tác vụ';
    return NextResponse.json(
      { error: { code: 'GET_JOB_FAILED', message } },
      { status: 500 }
    );
  }
}
