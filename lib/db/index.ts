import { getSupabaseAdmin } from '../supabase/server';
import { env } from '../env';
import { CREDIT_PACKS } from '@/config/pricing';
import type {
  Order,
  CreditLedgerEntry,
  VideoJob,
  UserProfile,
  ProviderKey,
  AuditLogEntry,
  JobOptions,
} from '../types';
import type { TokenBreakdown, TokenLedgerEntry } from '@/lib/tokens/types';

/**
 * Checks whether live Supabase Postgres credentials have been supplied
 */
export function isSupabaseConfigured(): boolean {
  return (
    !!env.NEXT_PUBLIC_SUPABASE_URL &&
    !env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder') &&
    !!env.SUPABASE_SECRET_KEY &&
    !env.SUPABASE_SECRET_KEY.includes('placeholder')
  );
}

// ==========================================
// SUPABASE POSTGRESQL REPOSITORY
// Strictly persistent database with atomic transactions
// ==========================================

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) {
    return null;
  }
  return data as UserProfile;
}


/**
 * Tổng hợp token cho giao diện: số dư, token nạp thêm, trạng thái gói và tiến độ kỳ.
 * RPC get_token_breakdown đồng bộ hết hạn và token hồi trước khi đọc.
 */
export async function getTokenBreakdown(userId: string): Promise<TokenBreakdown> {
  const supabase = getSupabaseAdmin();
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.rpc('get_token_breakdown', { p_user_id: userId });
    if (!error && data && typeof data === 'object') {
      return data as TokenBreakdown;
    }
  }
  const balance = await getUserCreditBalance(userId);
  return { balance, permanent: balance, plan: null };
}

/** Lịch sử biến động token gần nhất (sổ cái, mới nhất trước). */
export async function getRecentTokenLedger(userId: string, limit = 12): Promise<TokenLedgerEntry[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('credit_ledger')
    .select('id, delta, balance_after, reason, created_at')
    .eq('user_id', userId)
    .order('seq', { ascending: false })
    .limit(limit);
  if (error) {
    console.error('[db] getRecentTokenLedger:', error.message);
    return [];
  }
  return (data ?? []) as TokenLedgerEntry[];
}

export async function getUserCreditBalance(userId: string): Promise<number> {
  const supabase = getSupabaseAdmin();

  if (isSupabaseConfigured()) {
    // refresh_token_balance: hết hạn token quá hạn và cấp token hồi trước khi đọc số dư
    const { data, error } = await supabase.rpc('refresh_token_balance', {
      p_user_id: userId,
    });
    if (!error && typeof data === 'number') {
      return data;
    }
  }

  // Direct ledger lookup as fallback
  const { data: ledgerEntries } = await supabase
    .from('credit_ledger')
    .select('balance_after')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1);

  if (ledgerEntries && ledgerEntries.length > 0) {
    return ledgerEntries[0].balance_after;
  }

  return 0;
}

/**
 * Kiểm tra xem người dùng đã từng mua gói dùng thử (pack_trial) và thanh toán thành công chưa
 */
export async function hasUserPurchasedTrial(userId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from('orders')
    .select('id')
    .eq('user_id', userId)
    .eq('pack_id', 'pack_trial')
    .eq('status', 'paid')
    .limit(1);

  return !!(data && data.length > 0);
}

/**
 * Lấy giới hạn tác vụ video đồng thời (max_concurrent) của người dùng dựa trên gói tháng đang sở hữu
 */
export async function getUserConcurrentLimit(userId: string): Promise<number> {
  const profile = await getUserProfile(userId);
  if (profile?.plan_id && profile.plan_expires_at) {
    const expiresAt = new Date(profile.plan_expires_at).getTime();
    if (expiresAt > Date.now()) {
      const plan = CREDIT_PACKS.find((p) => p.id === profile.plan_id);
      if (plan?.maxConcurrent) return plan.maxConcurrent;
    }
  }
  return 1; // Mặc định 1 tác vụ đồng thời
}

/**
 * Đếm số lượng tác vụ đang ở trạng thái queued hoặc running của người dùng
 */
/**
 * Job queued/running quá lâu được coi là bị treo (worker chết, job lỗi không cập nhật trạng thái).
 * Các job này không được tính vào giới hạn đồng thời, nếu không một job treo từ nhiều tháng trước
 * sẽ khóa người dùng vĩnh viễn với lỗi 429.
 */
export const STALE_JOB_MAX_AGE_MS = 3 * 60 * 60 * 1000;

export async function getUserActiveJobsCount(userId: string): Promise<number> {
  const supabase = getSupabaseAdmin();
  const since = new Date(Date.now() - STALE_JOB_MAX_AGE_MS).toISOString();
  const { count } = await supabase
    .from('jobs')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .in('status', ['queued', 'running'])
    .gte('created_at', since);

  return count || 0;
}

/**
 * Tạo đơn hàng mới nạp credit/mua plan.
 * Server tự tra cứu giá trị và số credit từ bảng credit_packs, không nhận giá từ client.
 */
export async function createOrder(userId: string, packId: string): Promise<Order> {
  const pack = CREDIT_PACKS.find((p) => p.id === packId);
  if (!pack) {
    throw new Error('INVALID_PACK_ID: Gói nạp không tồn tại trong hệ thống');
  }

  // Kiểm tra gói dùng thử chỉ được mua 1 lần
  if (packId === 'pack_trial') {
    const alreadyPurchased = await hasUserPurchasedTrial(userId);
    if (alreadyPurchased) {
      throw new Error('TRIAL_ALREADY_PURCHASED: Bạn đã sử dụng gói dùng thử trước đó. Mỗi tài khoản chỉ được mua 1 lần.');
    }
  }

  // Toàn bộ logic (xóa pending quá 30 phút, tối đa 5 đơn/phút, mã duy nhất) nằm trong
  // hàm create_pending_order (migration 020). Không có nhánh dự phòng: lỗi thì báo lỗi, không tạo đơn ảo.
  const prefix = env.PAYMENT_PREFIX || 'SON';
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('create_pending_order', {
    p_user_id: userId,
    p_pack_id: packId,
    p_prefix: prefix,
    p_amount_vnd: pack.priceVnd,
    p_credits: pack.credits,
  });

  if (error) {
    if (error.message.includes('ORDER_RATE_LIMITED')) {
      throw new Error('ORDER_RATE_LIMITED: Bạn tạo đơn quá nhanh (tối đa 5 đơn mỗi phút). Vui lòng thử lại sau ít phút.');
    }
    throw new Error(`CREATE_ORDER_FAILED: ${error.message}`);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new Error('CREATE_ORDER_FAILED: Không tạo được mã đơn, vui lòng thử lại');
  }
  return row as Order;
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .single();

  if (error || !data) return null;
  return data as Order;
}

export async function getOrderByCode(code: string): Promise<Order | null> {
  const normalized = code.trim().toUpperCase();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('code', normalized)
    .single();

  if (error || !data) return null;
  return data as Order;
}

export async function getUserOrders(userId: string): Promise<Order[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data as Order[];
}

export async function getAllOrders(): Promise<Order[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data as Order[];
}

export async function hasSepayTransaction(txId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from('payments')
    .select('id')
    .eq('sepay_transaction_id', txId)
    .single();

  return !!data;
}

/**
 * Xử lý xác nhận thanh toán nguyên tử từ SePay Webhook hoặc Admin
 */
export async function confirmOrderPayment(
  order: Order,
  amountVnd: number,
  sepayTransactionId: string,
  rawPayload: Record<string, unknown>,
  actor: string = 'sepay_webhook'
): Promise<{ success: boolean; creditsAdded: number; newBalance: number }> {
  const supabase = getSupabaseAdmin();

  // Sử dụng Stored Procedure nguyên tử apply_sepay_payment
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.rpc('apply_sepay_payment', {
      p_tx_id: sepayTransactionId,
      p_amount: amountVnd,
      p_order_code: order.code,
      p_raw: rawPayload,
    });

    if (!error && data) {
      if (data.status === 'credited') {
        return {
          success: true,
          creditsAdded: data.credits || order.credits,
          newBalance: data.new_balance,
        };
      }
      if (data.status === 'duplicate') {
        const balance = await getUserCreditBalance(order.user_id);
        return { success: true, creditsAdded: 0, newBalance: balance };
      }
    }
  }

  // 1. Kiểm tra chống cộng trùng (Idempotency check)
  if (await hasSepayTransaction(sepayTransactionId)) {
    const currentBalance = await getUserCreditBalance(order.user_id);
    return { success: true, creditsAdded: 0, newBalance: currentBalance };
  }

  const now = new Date().toISOString();
  const currentBalance = await getUserCreditBalance(order.user_id);
  const newBalance = currentBalance + order.credits;

  // 2. Chèn vào bảng payments
  const { error: paymentErr } = await supabase.from('payments').insert({
    sepay_transaction_id: sepayTransactionId,
    order_id: order.id,
    amount_vnd: amountVnd,
    raw: rawPayload,
    received_at: now,
  });

  if (paymentErr) {
    console.warn('[DB Payment Insert Warning]', paymentErr.message);
  }

  // 3. Cập nhật đơn hàng sang paid
  await supabase
    .from('orders')
    .update({ status: 'paid', paid_at: now })
    .eq('id', order.id);

  // 4. Thêm dòng vào Sổ cái credit_ledger (Append-only)
  await supabase.from('credit_ledger').insert({
    user_id: order.user_id,
    delta: order.credits,
    balance_after: newBalance,
    reason: actor === 'admin_manual' ? 'admin_manual_confirm' : 'order_payment',
    ref_type: 'order',
    ref_id: order.id,
    created_at: now,
  });

  // 5. Ghi nhật ký kiểm toán
  await supabase.from('audit_log').insert({
    actor,
    action: 'payment_confirmed',
    target: order.id,
    detail: { sepayTransactionId, amountVnd, credits: order.credits, newBalance },
    created_at: now,
  });

  return { success: true, creditsAdded: order.credits, newBalance };
}

/**
 * Trừ credit nguyên tử và khởi tạo tác vụ video trong hàng đợi (queued).
 * Kiểm tra giới hạn tác vụ đồng thời (max_concurrent).
 */
export async function debitAndCreateJob(
  userId: string,
  prompt: string,
  options: JobOptions,
  creditCost: number,
  provider: string = 'wan2.2',
  kind: 'video' | 'image' | 'prompt' | 'script' = 'video'
): Promise<{ job: VideoJob; newBalance: number }> {
  const supabase = getSupabaseAdmin();

  // Chặn tạo job miễn phí từ luồng web/API. Chỉ job cá nhân (desktop, ghi trực tiếp vào DB)
  // mới được cost 0, và luồng này không bao giờ đi qua đây.
  if (provider === 'personal' || !(creditCost > 0)) {
    throw new Error('INVALID_INPUT: Số credit của tác vụ phải lớn hơn 0.');
  }

  // Kiểm tra giới hạn tác vụ chạy đồng thời
  const [maxConcurrent, activeCount] = await Promise.all([
    getUserConcurrentLimit(userId),
    getUserActiveJobsCount(userId),
  ]);

  if (activeCount >= maxConcurrent) {
    throw new Error(
      `MAX_CONCURRENT_EXCEEDED: Bạn đang có ${activeCount} tác vụ đang trong hàng đợi hoặc đang tạo (giới hạn tối đa ${maxConcurrent} tác vụ đồng thời). Vui lòng đợi tác vụ hoàn tất trước khi tạo mới.`
    );
  }

  // Gọi stored procedure Postgres thực hiện khóa dòng FOR UPDATE và trừ credit nguyên tử
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.rpc('debit_and_create_job', {
      p_user_id: userId,
      p_prompt: prompt,
      p_options: options,
      p_credit_cost: creditCost,
      p_provider: provider,
      p_kind: kind,
    });

    if (error) {
      if (error.message.includes('INSUFFICIENT_CREDITS')) {
        throw new Error('INSUFFICIENT_CREDITS');
      }
      if (error.message.includes('USER_NOT_FOUND')) {
        throw new Error('USER_NOT_FOUND');
      }
      throw new Error(`DATABASE_ERROR: ${error.message}`);
    }

    const jobRecord = await getJobById(data.job_id);
    return {
      job: jobRecord || {
        id: data.job_id,
        user_id: userId,
        status: 'queued',
        prompt,
        options,
        credit_cost: creditCost,
        provider,
        attempts: 0,
        created_at: new Date().toISOString(),
      },
      newBalance: data.new_balance,
    };
  }

  // Fallback chỉ dùng khi phát triển. Trên production, thiếu Supabase phải báo lỗi, không được tạo job giả.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('DATABASE_ERROR: Supabase chưa được cấu hình trên máy chủ');
  }
  const currentBalance = await getUserCreditBalance(userId);
  if (currentBalance < creditCost) {
    throw new Error('INSUFFICIENT_CREDITS');
  }

  const newBalance = currentBalance - creditCost;
  const now = new Date().toISOString();

  const job: VideoJob = {
    id: `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    user_id: userId,
    status: 'queued',
    kind,
    prompt,
    options,
    credit_cost: creditCost,
    provider,
    attempts: 0,
    created_at: now,
  };

  await supabase.from('jobs').insert(job);
  await supabase.from('credit_ledger').insert({
    user_id: userId,
    delta: -creditCost,
    balance_after: newBalance,
    reason: 'job_creation',
    ref_type: 'job',
    ref_id: job.id,
    created_at: now,
  });

  return { job, newBalance };
}

/**
 * Hoàn credit idempotent khi tác vụ video thất bại trong worker
 */
export async function refundFailedJob(
  jobId: string,
  reason: string = 'job_failed'
): Promise<{ success: boolean; newBalance: number }> {
  const supabase = getSupabaseAdmin();

  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.rpc('refund_failed_job', {
      p_job_id: jobId,
      p_reason: reason,
    });
    if (!error && data) {
      return { success: true, newBalance: data.new_balance };
    }
    if (error) {
      if (error.message.includes('JOB_NOT_FAILED')) throw new Error('JOB_NOT_FAILED');
      if (error.message.includes('JOB_NOT_FOUND')) throw new Error('JOB_NOT_FOUND');
      throw new Error(error.message);
    }
  }

  // Direct refund logic fallback
  const job = await getJobById(jobId);
  if (!job) throw new Error('JOB_NOT_FOUND');
  if (job.status !== 'failed') throw new Error('JOB_NOT_FAILED');

  const { data: existingRefund } = await supabase
    .from('credit_ledger')
    .select('id')
    .eq('ref_type', 'job')
    .eq('ref_id', jobId)
    .eq('reason', reason)
    .single();

  const currentBalance = await getUserCreditBalance(job.user_id);
  if (existingRefund) {
    return { success: true, newBalance: currentBalance };
  }

  const newBalance = currentBalance + job.credit_cost;
  const now = new Date().toISOString();

  await supabase.from('jobs').update({ status: 'refunded' }).eq('id', jobId);
  await supabase.from('credit_ledger').insert({
    user_id: job.user_id,
    delta: job.credit_cost,
    balance_after: newBalance,
    reason,
    ref_type: 'job',
    ref_id: jobId,
    created_at: now,
  });

  return { success: true, newBalance };
}

/** Job gần nhất của người dùng. Giới hạn số dòng: trước đây tải toàn bộ lịch sử mỗi lần làm mới. */
export async function getUserJobs(userId: string, limit = 50): Promise<VideoJob[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data as VideoJob[];
}

export async function getJobById(jobId: string): Promise<VideoJob | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', jobId)
    .single();

  if (error || !data) return null;
  return data as VideoJob;
}

/**
 * Hủy tác vụ trong hàng đợi và hoàn lại credit nguyên tử
 */
export async function cancelQueuedJob(
  jobId: string,
  userId: string
): Promise<{ success: boolean; newBalance: number }> {
  const supabase = getSupabaseAdmin();

  // Gọi RPC nguyên tử cancel_queued_job trong Migration 003
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.rpc('cancel_queued_job', {
      p_job_id: jobId,
      p_user_id: userId,
    });

    if (error) {
      if (error.message.includes('JOB_NOT_FOUND')) throw new Error('JOB_NOT_FOUND');
      if (error.message.includes('JOB_NOT_CANCELLABLE')) throw new Error('CANNOT_CANCEL_ACTIVE_JOB');
      throw new Error(error.message);
    }

    return {
      success: true,
      newBalance: data?.new_balance ?? (await getUserCreditBalance(userId)),
    };
  }

  // Fallback
  const job = await getJobById(jobId);
  if (!job) throw new Error('JOB_NOT_FOUND');
  if (job.user_id !== userId) throw new Error('FORBIDDEN');
  if (job.status !== 'queued') throw new Error('CANNOT_CANCEL_ACTIVE_JOB');

  await supabase.from('jobs').update({ status: 'cancelled' }).eq('id', jobId);
  return refundFailedJob(jobId, 'job_cancelled');
}

export async function adjustUserCredits(
  userId: string,
  delta: number,
  reason: string,
  actor: string
): Promise<{ newBalance: number }> {
  const currentBalance = await getUserCreditBalance(userId);
  const newBalance = currentBalance + delta;
  if (newBalance < 0) {
    throw new Error('Số dư credit không thể âm sau khi điều chỉnh');
  }

  const now = new Date().toISOString();
  const supabase = getSupabaseAdmin();

  await supabase.from('credit_ledger').insert({
    user_id: userId,
    delta,
    balance_after: newBalance,
    reason: `admin_adjustment: ${reason}`,
    ref_type: 'admin',
    ref_id: actor,
    created_at: now,
  });

  await supabase.from('audit_log').insert({
    actor,
    action: 'credit_adjustment',
    target: userId,
    detail: { delta, reason, newBalance },
    created_at: now,
  });

  return { newBalance };
}

export async function getProviderKeys(): Promise<ProviderKey[]> {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from('provider_keys')
    .select('id, provider, label, key_encrypted, enabled, max_concurrent, in_flight, cooldown_until, last_error, updated_at');

  return (data as ProviderKey[]) || [];
}

export async function getAuditLogs(): Promise<AuditLogEntry[]> {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from('audit_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  return (data as AuditLogEntry[]) || [];
}
