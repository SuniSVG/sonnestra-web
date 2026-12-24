import { NextRequest, NextResponse } from 'next/server';
import { adminOrderConfirmSchema } from '@/lib/validations/api';
import { getOrderById, confirmOrderPayment } from '@/lib/db';
import { requireServerAdmin } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    // Xác thực quyền Admin từ phiên Supabase & bảng profiles
    const authResult = await requireServerAdmin(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user: adminUser } = authResult;

    const body = await req.json();
    const parseResult = adminOrderConfirmSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Vui lòng cung cấp mã đơn hàng và lý do xác nhận' } },
        { status: 400 }
      );
    }

    const { orderId, reason } = parseResult.data;
    const order = await getOrderById(orderId);

    if (!order) {
      return NextResponse.json(
        { error: { code: 'ORDER_NOT_FOUND', message: 'Không tìm thấy đơn hàng' } },
        { status: 404 }
      );
    }

    if (order.status === 'paid') {
      return NextResponse.json(
        { error: { code: 'ALREADY_PAID', message: 'Đơn hàng này đã được xác nhận thanh toán rồi' } },
        { status: 400 }
      );
    }

    const result = await confirmOrderPayment(
      order,
      order.amount_vnd,
      `manual_admin_${Date.now()}`,
      { manual_reason: reason, admin_id: adminUser.id, admin_email: adminUser.email },
      `admin:${adminUser.email}`
    );

    return NextResponse.json({
      success: true,
      message: 'Đã xác nhận thanh toán thủ công và cộng credit thành công',
      orderId: order.id,
      creditsAdded: result.creditsAdded,
      newBalance: result.newBalance,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi xử lý xác nhận đơn';
    return NextResponse.json(
      { error: { code: 'ADMIN_CONFIRM_FAILED', message } },
      { status: 500 }
    );
  }
}
