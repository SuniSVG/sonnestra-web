import { NextRequest, NextResponse } from 'next/server';
import { getOrderById } from '@/lib/db';
import { enforceIpLimit } from '@/lib/security/ip-rate-limit';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const limited = await enforceIpLimit(req, 'order-status', 60, 60);
    if (limited) return limited;
    const { id } = await params;
    const order = await getOrderById(id);

    if (!order) {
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
    const message = error instanceof Error ? error.message : 'Lỗi kiểm tra trạng thái';
    return NextResponse.json(
      { error: { code: 'STATUS_CHECK_FAILED', message } },
      { status: 500 }
    );
  }
}
