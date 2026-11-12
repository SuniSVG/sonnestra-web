import { NextRequest, NextResponse } from 'next/server';
import { requireServerAdmin } from '@/lib/supabase/server';
import { matchPaymentSchema } from '@/lib/validations/admin-payments';
import { matchUnmatchedPayment } from '@/lib/db/admin-payments';

const STATUS_MESSAGE: Record<string, string> = {
  payment_not_found: 'Không tìm thấy giao dịch.',
  already_matched: 'Giao dịch này đã được ghép với đơn khác.',
  order_not_found: 'Không tìm thấy đơn hàng.',
  already_paid: 'Đơn này đã được thanh toán rồi.',
  not_payable: 'Đơn này không ở trạng thái có thể thanh toán.',
  underpaid: 'Số tiền chuyển ít hơn số tiền của đơn. Không thể ghép.',
};

/** Ghép một giao dịch chưa khớp với một đơn và cộng credit. Chỉ admin. */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireServerAdmin(req);
    if ('response' in auth) return auth.response;
    const { user } = auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Dữ liệu không đúng định dạng.' } }, { status: 400 });
    }

    const parsed = matchPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' } },
        { status: 400 }
      );
    }

    const { paymentId, orderId, reason } = parsed.data;
    const actor = `admin:${user.email}`;
    const result = await matchUnmatchedPayment(paymentId, orderId, actor, reason);

    if (result.status !== 'credited') {
      return NextResponse.json(
        {
          error: {
            code: String(result.status).toUpperCase(),
            message: STATUS_MESSAGE[result.status] ?? 'Không ghép được giao dịch.',
          },
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Đã ghép với đơn ${result.order_code} và cộng ${result.credits} credit.`,
      newBalance: result.new_balance,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi ghép giao dịch';
    console.error('[admin/payments/match]', message);
    return NextResponse.json({ error: { code: 'MATCH_FAILED', message: 'Không ghép được giao dịch. Vui lòng thử lại.' } }, { status: 500 });
  }
}
