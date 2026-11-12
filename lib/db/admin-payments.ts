import { getSupabaseAdmin } from '../supabase/server';

export interface UnmatchedPayment {
  id: string;
  sepay_transaction_id: string;
  amount_vnd: number;
  received_at: string;
  content: string;
  account_number: string | null;
}

export interface OpenOrder {
  id: string;
  code: string;
  user_id: string;
  user_email: string;
  pack_id: string;
  amount_vnd: number;
  credits: number;
  status: string;
  created_at: string;
}

/** Giao dịch có tiền nhưng chưa gắn với đơn nào. */
export async function listUnmatchedPayments(limit = 100): Promise<UnmatchedPayment[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('payments')
    .select('id, sepay_transaction_id, amount_vnd, received_at, raw')
    .is('order_id', null)
    .order('received_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const raw = (row.raw ?? {}) as Record<string, unknown>;
    return {
      id: row.id,
      sepay_transaction_id: row.sepay_transaction_id,
      amount_vnd: row.amount_vnd,
      received_at: row.received_at,
      content: String(raw.content ?? ''),
      account_number: raw.accountNumber ? String(raw.accountNumber) : null,
    };
  });
}

/** Đơn đang chờ hoặc đã hết hạn trong 24 giờ gần nhất, kèm email khách. */
export async function listOpenOrders(): Promise<OpenOrder[]> {
  const supabase = getSupabaseAdmin();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('orders')
    .select('id, code, user_id, pack_id, amount_vnd, credits, status, created_at')
    .in('status', ['pending', 'expired'])
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) return [];

  const userIds = Array.from(new Set(data.map((o) => o.user_id)));
  const { data: profiles } = await supabase.from('profiles').select('id, email').in('id', userIds);
  const emailById = new Map((profiles ?? []).map((p) => [p.id, p.email as string]));

  return data.map((o) => ({
    ...o,
    user_email: emailById.get(o.user_id) ?? '',
  }));
}

export interface MatchResult {
  status: string;
  [key: string]: unknown;
}

/** Gọi hàm SQL ghép (khóa hàng, kiểm tra số tiền, cộng credit), rồi ghi audit log khi thành công. */
export async function matchUnmatchedPayment(
  paymentId: string,
  orderId: string,
  actor: string,
  reason: string
): Promise<MatchResult> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('match_unmatched_payment', {
    p_payment_id: paymentId,
    p_order_id: orderId,
    p_actor: actor,
  });
  if (error) throw new Error(error.message);
  const result = (data ?? { status: 'unknown' }) as MatchResult;

  if (result.status === 'credited') {
    await supabase.from('audit_log').insert({
      actor,
      action: 'payment_matched_manual',
      target: orderId,
      detail: { paymentId, reason, credits: result.credits, newBalance: result.new_balance },
      created_at: new Date().toISOString(),
    });
  }
  return result;
}
