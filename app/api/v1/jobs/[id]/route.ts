import { NextRequest } from 'next/server';
import { getJobById } from '@/lib/db';
import { requireApiKey } from '@/lib/api-v1/auth';
import { presentJob } from '@/lib/api-v1/present';
import { apiError, apiOk } from '@/lib/api-v1/respond';

/** GET /api/v1/jobs/{id}. Trả cùng một lỗi cho "không tồn tại" và "không phải của bạn". */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    const { id } = await params;
    const job = await getJobById(id);
    if (!job || job.user_id !== auth.ctx.userId) {
      return apiError(404, 'NOT_FOUND', 'Không tìm thấy tác vụ này.');
    }
    return apiOk(presentJob(job));
  } catch (err) {
    console.error('[api/v1/jobs/:id GET] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Không tải được tác vụ.');
  }
}
