import { NextRequest, NextResponse } from 'next/server';
import { createOrderSchema } from '@/lib/validations/api';
import { createOrder, getUserOrders } from '@/lib/db';
import { requireServerUser } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  try {
    // 1. Xác thực phiên người dùng từ Supabase Server Session
    const authResult = await requireServerUser(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user } = authResult;

    // Giới hạn tần suất: tối đa 5 đơn / phút / người dùng
    const rate = checkRateLimit(`order:${user.id}`, 5, 60 * 1000);
    if (!rate.success) {
      return NextResponse.json(
        { error: { code: 'RATE_LIMIT_EXCEEDED', message: `Bạn thao tác quá nhanh. Vui lòng đợi ${Math.ceil(rate.resetInMs / 1000)} giây.` } },
        { status: 429 }
      );
    }

    // 2. Kiểm tra input bằng Zod
    const body = await req.json();
    const parseResult = createOrderSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Gói credit không hợp lệ' } },
        { status: 400 }
      );
    }

    const { packId } = parseResult.data;
    const order = await createOrder(user.id, packId);

    return NextResponse.json({
      success: true,
      order,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi tạo đơn hàng';
    if (message.includes('ORDER_RATE_LIMITED')) {
      return NextResponse.json(
        {
          error: {
            code: 'ORDER_RATE_LIMITED',
            message: 'Bạn tạo đơn quá nhanh (tối đa 5 đơn mỗi phút). Vui lòng thử lại sau ít phút.',
          },
        },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }
    if (message.includes('TRIAL_ALREADY_PURCHASED')) {
      return NextResponse.json(
        {
          error: {
            code: 'TRIAL_ALREADY_PURCHASED',
            message: 'Tài khoản của bạn đã sử dụng gói dùng thử trước đó. Mỗi tài khoản chỉ được mua gói dùng thử 1 lần duy nhất.',
          },
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: { code: 'CREATE_ORDER_FAILED', message } },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    // Xác thực phiên người dùng từ Supabase Server Session
    const authResult = await requireServerUser(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user } = authResult;

    const orders = await getUserOrders(user.id);

    return NextResponse.json({
      success: true,
      orders,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi lấy danh sách đơn hàng';
    return NextResponse.json(
      { error: { code: 'FETCH_ORDERS_FAILED', message } },
      { status: 500 }
    );
  }
}
