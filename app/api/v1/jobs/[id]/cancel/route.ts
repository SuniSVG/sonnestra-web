import { NextRequest } from 'next/server';
import { cancelQueuedJob } from '@/lib/db';
import { requireApiKey } from '@/lib/api-v1/auth';
import { apiError, apiOk } from '@/lib/api-v1/respond';

/** POST /api/v1/jobs/{id}/cancel: chỉ hủy được job đang xếp hàng, credit được hoàn. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    const { id } = await params;
    const result = await cancelQueuedJob(id, auth.ctx.userId);
    return apiOk({ id, status: 'cancelled', credit_balance: result.newBalance });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'CANCEL_FAILED';
    if (message === 'JOB_NOT_FOUND') return apiError(404, 'NOT_FOUND', 'Không tìm thấy tác vụ này.');
    if (message === 'FORBIDDEN') return apiError(404, 'NOT_FOUND', 'Không tìm thấy tác vụ này.');
    if (message === 'CANNOT_CANCEL_ACTIVE_JOB') {
      return apiError(409, 'NOT_CANCELLABLE', 'Chỉ hủy được tác vụ đang xếp hàng.');
    }
    console.error('[api/v1/jobs/:id/cancel] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Không hủy được tác vụ.');
  }
}
