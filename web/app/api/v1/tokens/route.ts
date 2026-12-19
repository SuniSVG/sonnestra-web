import { NextRequest } from 'next/server';
import { getTokenBreakdown } from '@/lib/db';
import { requireApiKey } from '@/lib/api-v1/auth';
import { apiError, apiOk } from '@/lib/api-v1/respond';

/** GET /api/v1/tokens: tổng hợp token (gói, hồi, nạp thêm) của tài khoản. */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    const data = await getTokenBreakdown(auth.ctx.userId);
    return apiOk(data);
  } catch (err) {
    console.error('[api/v1/tokens] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Could not load the token balance.');
  }
}
