import { NextRequest } from 'next/server';
import { getUserConcurrentLimit, getUserCreditBalance } from '@/lib/db';
import { requireApiKey } from '@/lib/api-v1/auth';
import { apiError, apiOk } from '@/lib/api-v1/respond';

/**
 * GET /api/v1/me: thông tin tài khoản sở hữu khóa, số dư credit,
 * và max_concurrent (số tác vụ chạy đồng thời tối đa theo gói) để client không vượt giới hạn.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    const [balance, maxConcurrent] = await Promise.all([
      getUserCreditBalance(auth.ctx.userId),
      getUserConcurrentLimit(auth.ctx.userId),
    ]);
    return apiOk({
      user_id: auth.ctx.userId,
      credit_balance: balance,
      max_concurrent: maxConcurrent,
    });
  } catch (err) {
    console.error('[api/v1/me] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Không tải được thông tin tài khoản.');
  }
}
