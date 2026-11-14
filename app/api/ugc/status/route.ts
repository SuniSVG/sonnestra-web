import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { getUgcVpsConfig } from '@/lib/ugc/vps';
import { UGC_RUN_START_FEE, UGC_TOKENS_PER_5S } from '@/config/pricing';

/** Trạng thái chung cho mọi người dùng đã đăng nhập. Không trả địa chỉ hay khóa VPS. */
export async function GET(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;

  return NextResponse.json({
    role: auth.user.role,
    available: getUgcVpsConfig() !== null,
    demoAvailable: true,
    startFee: UGC_RUN_START_FEE,
    tokensPer5s: UGC_TOKENS_PER_5S,
  });
}
