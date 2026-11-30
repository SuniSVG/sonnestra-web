import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { getTokenBreakdown } from '@/lib/db';
import { enforceUserLimit } from '@/lib/security/ip-rate-limit';

/** Tổng hợp token của người đang đăng nhập (dùng cho Navbar). */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireServerUser(req);
    if ('response' in auth) return auth.response;
    const limited = await enforceUserLimit(auth.user.id, 'tokens', 60, 60);
    if (limited) return limited;
    const data = await getTokenBreakdown(auth.user.id);
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    console.error('[api/tokens GET]', err);
    return NextResponse.json(
      { error: { code: 'TOKENS_FETCH_FAILED', message: 'Không tải được số dư token.' } },
      { status: 500 }
    );
  }
}
