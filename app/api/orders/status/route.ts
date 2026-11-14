import { getAdminClient } from '../../../../src/lib/server/supabaseAdmin';
import { json } from '../../../../src/lib/server/http';

export const runtime = 'nodejs';

// POST /api/orders/status  { code, email }
// Cần cả mã đơn lẫn email để xem trạng thái. Trả về cùng một thông báo nếu sai.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { code?: unknown; email?: unknown } | null;
  if (!body || typeof body.code !== 'string' || typeof body.email !== 'string') {
    return json({ error: 'Thiếu mã đơn hoặc email.' }, 400);
  }

  const { data, error } = await getAdminClient()
    .from('orders')
    .select('code, status, amount_due, amount_paid, expires_at, flag, paid_at')
    .eq('code', body.code.trim().toUpperCase())
    .eq('email', body.email.trim().toLowerCase())
    .maybeSingle();

  if (error) return json({ error: 'Lỗi hệ thống, vui lòng thử lại.' }, 500);
  if (!data) return json({ error: 'Không tìm thấy đơn hàng khớp mã và email.' }, 404);

  return json({
    code: data.code,
    status: data.status,
    amountDue: data.amount_due,
    amountPaid: data.amount_paid,
    expiresAt: data.expires_at,
    paidAt: data.paid_at,
    flag: data.flag,
  });
}
