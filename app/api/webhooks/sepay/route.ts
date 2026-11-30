import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { env } from '@/lib/env';
import { enforceIpLimit } from '@/lib/security/ip-rate-limit';

function safeEqual(a: string, b: string): boolean {
  try {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length && crypto.timingSafeEqual(x, y);
  } catch {
    return false;
  }
}

/**
 * SePay Webhook Endpoint
 * Tiếp nhận thông báo chuyển khoản ngân hàng tự động, xử lý atomic qua RPC apply_sepay_payment
 */
export async function POST(req: NextRequest) {
  const limited = await enforceIpLimit(req, 'webhook-sepay', 120, 60);
  if (limited) return limited;
  const expected = process.env.SEPAY_API_KEY;
  if (!expected) {
    console.error('[SePay Webhook] LỖI CẤU HÌNH: SEPAY_API_KEY chưa được thiết lập hoặc dùng khóa demo');
    return NextResponse.json(
      { error: { code: 'MISCONFIGURED', message: 'Hệ thống chưa thiết lập SEPAY_API_KEY' } },
      { status: 500 }
    );
  }

  // Chấp nhận cả "Apikey <key>" và "Bearer <key>" cũng như x-api-key
  const rawAuth = req.headers.get('authorization') ?? req.headers.get('x-api-key') ?? '';
  const incoming = rawAuth.replace(/^(Apikey|Bearer)\s+/i, '').trim();

  if (!safeEqual(incoming, expected)) {
    console.warn('[SePay Webhook] Khóa xác thực không hợp lệ');
    return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
  }

  const payload = await req.json().catch(() => null);
  if (!payload || payload.transferType !== 'in') {
    return NextResponse.json({ success: true, ignored: 'not_incoming' });
  }

  // Khớp mã đơn hàng: cùng nguồn tiền tố với lúc tạo đơn (lib/env), kèm tiền tố cũ "SN" để không bỏ sót đơn cũ.
  // Không dùng \b vì nội dung chuyển khoản thường dính liền chữ (ví dụ "SON829104CK").
  const text = `${payload.content ?? ''} ${payload.code ?? ''}`.toUpperCase();
  const prefixes = Array.from(new Set([env.PAYMENT_PREFIX || 'SON', 'SON', 'SN']));
  const regex = new RegExp(`(${prefixes.join('|')})(\\d{6})(?!\\d)`);
  const match = text.match(regex);

  if (!match) {
    // Giao dịch có tiền nhưng nội dung không có mã đơn: LƯU LẠI để admin đối soát, KHÔNG cộng credit tự động.
    // Trùng sepay_transaction_id thì bỏ qua (unique constraint), nên SePay gửi lại vẫn an toàn.
    try {
      const admin = createAdminClient();
      const amount = Number(payload.transferAmount);
      if (payload.id !== undefined && Number.isFinite(amount) && amount > 0) {
        await admin
          .from('payments')
          .upsert(
            {
              sepay_transaction_id: String(payload.id),
              order_id: null,
              amount_vnd: amount,
              raw: payload,
            },
            { onConflict: 'sepay_transaction_id', ignoreDuplicates: true }
          );
      }
    } catch (err: unknown) {
      console.error('[sepay] lưu giao dịch chưa khớp thất bại:', err);
    }
    return NextResponse.json({
      success: true,
      ignored: 'no_order_code',
      message: 'Không tìm thấy mã đơn hàng phù hợp trong nội dung chuyển khoản',
    });
  }

  const orderCode = `${match[1]}${match[2]}`.toUpperCase();

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.rpc('apply_sepay_payment', {
      p_tx_id: String(payload.id),
      p_amount: Number(payload.transferAmount),
      p_order_code: orderCode,
      p_raw: payload,
    });

    if (error) {
      // Trả 500 để SePay gửi lại. Không trả 200 khi lỗi hệ thống database.
      console.error('[sepay] apply_sepay_payment rpc error:', error.message);
      return NextResponse.json({ error: { code: 'INTERNAL', message: error.message } }, { status: 500 });
    }

    // Các trạng thái kết quả từ RPC: credited, duplicate, underpaid, unknown_order, already_paid
    return NextResponse.json({
      success: true,
      orderCode,
      result: data,
    });
  } catch (err: unknown) {
    console.error('[sepay] internal server error:', err);
    return NextResponse.json({ error: { code: 'INTERNAL' } }, { status: 500 });
  }
}
