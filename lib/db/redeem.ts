import { getSupabaseAdmin } from '../supabase/server';
import { generateRedeemCode, type RedeemResult } from '../redeem/format';

/** Gọi hàm SQL redeem_code: mọi kiểm tra giới hạn, quy cách và cấp token nằm trong một giao dịch. */
export async function redeemCode(userId: string, code: string, ip: string | null): Promise<RedeemResult> {
  const { data, error } = await getSupabaseAdmin().rpc('redeem_code', {
    p_user_id: userId,
    p_code: code,
    p_ip: ip,
  });
  if (error) throw new Error(`REDEEM_RPC_FAILED: ${error.message}`);
  if (!data || typeof data !== 'object' || typeof (data as { status?: unknown }).status !== 'string') {
    throw new Error('REDEEM_RPC_FAILED: phản hồi không hợp lệ');
  }
  return data as RedeemResult;
}

export interface RedeemHistoryEntry {
  tokens: number;
  created_at: string;
}

export interface RedeemOverview {
  /** Đã có ít nhất 1 đơn thanh toán thành công (điều kiện phổ biến nhất của mã). */
  hasPurchased: boolean;
  history: RedeemHistoryEntry[];
}

/** Dữ liệu hiển thị ở ô nhập mã: đã từng mua chưa và các mã đã nhận gần đây. */
export async function getRedeemOverview(userId: string, limit = 5): Promise<RedeemOverview> {
  const supabase = getSupabaseAdmin();
  const [paid, uses] = await Promise.all([
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'paid'),
    supabase
      .from('redeem_code_uses')
      .select('tokens, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit),
  ]);
  if (paid.error) console.error('[db] getRedeemOverview orders:', paid.error.message);
  if (uses.error) console.error('[db] getRedeemOverview uses:', uses.error.message);
  return {
    hasPurchased: (paid.count ?? 0) > 0,
    history: (uses.data ?? []) as RedeemHistoryEntry[],
  };
}

// ---------------------------------------------------------------------------------------------
// Quản trị
// ---------------------------------------------------------------------------------------------

export interface RedeemCodeRow {
  id: string;
  code: string;
  label: string;
  tokens: number;
  token_valid_days: number | null;
  active: boolean;
  starts_at: string | null;
  expires_at: string | null;
  max_redemptions: number | null;
  redeemed_count: number;
  require_purchase: boolean;
  min_paid_orders: number;
  min_paid_vnd: number;
  allowed_pack_ids: string[] | null;
  require_active_plan: boolean;
  min_account_age_hours: number;
  created_by: string | null;
  created_at: string;
}

export async function listRedeemCodes(limit = 200): Promise<RedeemCodeRow[]> {
  const { data, error } = await getSupabaseAdmin()
    .from('redeem_codes')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as RedeemCodeRow[];
}

export interface NewRedeemCodes {
  code?: string;
  count: number;
  label: string;
  tokens: number;
  tokenValidDays?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  maxRedemptions?: number | null;
  requirePurchase: boolean;
  minPaidOrders: number;
  minPaidVnd: number;
  allowedPackIds?: string[] | null;
  requireActivePlan: boolean;
  minAccountAgeHours: number;
}

const UNIQUE_VIOLATION = '23505';

export async function createRedeemCodes(input: NewRedeemCodes, actor: string): Promise<RedeemCodeRow[]> {
  const supabase = getSupabaseAdmin();
  const custom = input.code && input.code.length > 0 ? input.code : null;
  // Sinh hàng loạt: mỗi mã dùng 1 lượt, trừ khi admin chỉ định khác. Mã tự đặt: theo đúng thiết lập.
  const maxRedemptions = input.maxRedemptions ?? (custom ? null : input.count > 1 ? 1 : null);

  const base = {
    label: input.label,
    tokens: input.tokens,
    token_valid_days: input.tokenValidDays ?? null,
    starts_at: input.startsAt ?? null,
    expires_at: input.expiresAt ?? null,
    max_redemptions: maxRedemptions,
    require_purchase: input.requirePurchase,
    min_paid_orders: input.minPaidOrders,
    min_paid_vnd: input.minPaidVnd,
    allowed_pack_ids: input.allowedPackIds && input.allowedPackIds.length > 0 ? input.allowedPackIds : null,
    require_active_plan: input.requireActivePlan,
    min_account_age_hours: input.minAccountAgeHours,
    created_by: actor,
  };

  // Va chạm mã ngẫu nhiên gần như không xảy ra, nhưng vẫn thử lại vài lần cho chắc
  for (let attempt = 0; attempt < 4; attempt++) {
    const codes = custom ? [custom] : Array.from({ length: input.count }, () => generateRedeemCode(8));
    const { data, error } = await supabase
      .from('redeem_codes')
      .insert(codes.map((code) => ({ ...base, code })))
      .select('*');
    if (!error) {
      await supabase.from('audit_log').insert({
        actor,
        action: 'redeem_codes_created',
        target: custom ?? `${codes.length} mã ngẫu nhiên`,
        detail: { count: codes.length, tokens: input.tokens, label: input.label, maxRedemptions },
      });
      return (data ?? []) as RedeemCodeRow[];
    }
    if (error.code === UNIQUE_VIOLATION) {
      if (custom) throw new Error('CODE_EXISTS');
      continue;
    }
    throw new Error(error.message);
  }
  throw new Error('CODE_GENERATION_FAILED');
}

export async function setRedeemCodeActive(id: string, active: boolean, actor: string): Promise<RedeemCodeRow | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from('redeem_codes').update({ active }).eq('id', id).select('*').maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  await supabase.from('audit_log').insert({
    actor,
    action: active ? 'redeem_code_enabled' : 'redeem_code_disabled',
    target: (data as RedeemCodeRow).code,
    detail: { id },
  });
  return data as RedeemCodeRow;
}
