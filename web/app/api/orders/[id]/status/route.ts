import { NextRequest, NextResponse } from 'next/server';
import { getOrderById } from '@/lib/db';
import { requireServerUser } from '@/lib/supabase/server';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireServerUser(req);
    if ('response' in auth) return auth.response;

    const { id } = await params;
    const order = await getOrderById(id);

    // Chỉ chủ đơn (hoặc admin) được xem. Trả 404 để không lộ việc đơn có tồn tại.
    if (!order || (order.user_id !== auth.user.id && auth.user.role !== 'admin')) {
      return NextResponse.json(
        { error: { code: 'ORDER_NOT_FOUND', message: 'Không tìm thấy đơn hàng' } },
        { status: 404 }
      );
    }

    const now = new Date();
    const expiresAt = new Date(order.expires_at);
    const isExpired = order.status === 'pending' && now > expiresAt;

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        code: order.code,
        status: isExpired ? 'expired' : order.status,
        amountVnd: order.amount_vnd,
        credits: order.credits,
        expiresAt: order.expires_at,
        paidAt: order.paid_at,
      },
    });
  } catch (error: unknown) {
    console.error('[orders/status]', error);
    return NextResponse.json(
      { error: { code: 'STATUS_CHECK_FAILED', message: 'Lỗi kiểm tra trạng thái' } },
      { status: 500 }
    );
  }
}
