import { NextRequest } from 'next/server';
import { getUserCreditBalance } from '@/lib/db';
import { requireApiKey } from '@/lib/api-v1/auth';
import { apiError, apiOk } from '@/lib/api-v1/respond';

/** GET /api/v1/me: thông tin tài khoản sở hữu khóa và số dư credit. */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiKey(req);
    if ('response' in auth) return auth.response;

    const balance = await getUserCreditBalance(auth.ctx.userId);
    return apiOk({ user_id: auth.ctx.userId, credit_balance: balance });
  } catch (err) {
    console.error('[api/v1/me] lỗi:', err);
    return apiError(500, 'INTERNAL', 'Không tải được thông tin tài khoản.');
  }
}
