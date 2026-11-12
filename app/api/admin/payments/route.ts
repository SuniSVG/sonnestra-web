import { NextRequest, NextResponse } from 'next/server';
import { requireServerAdmin } from '@/lib/supabase/server';
import { listUnmatchedPayments, listOpenOrders } from '@/lib/db/admin-payments';

/** Danh sách giao dịch chưa khớp và đơn đang chờ để admin ghép. Chỉ admin. */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireServerAdmin(req);
    if ('response' in auth) return auth.response;

    const [payments, openOrders] = await Promise.all([listUnmatchedPayments(), listOpenOrders()]);
    return NextResponse.json({ success: true, payments, openOrders });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi tải giao dịch';
    console.error('[admin/payments GET]', message);
    return NextResponse.json({ error: { code: 'FETCH_FAILED', message } }, { status: 500 });
  }
}
