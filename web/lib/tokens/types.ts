import type { Locale } from '@/lib/i18n/config';
/** Kiểu dữ liệu token dùng chung giữa máy chủ và giao diện (không import module máy chủ). */

export interface PlanBreakdown {
  id: string;
  name: string;
  expires_at: string;
  period_days: number;
  days_left: number;
  daily: number;
  main_tokens: number;
  /** Tổng token dự kiến cho cả kỳ = token chính + token hồi mỗi ngày × số ngày kỳ */
  planned_total: number;
  /** Token gói đã được cấp trong kỳ (chính + hồi) */
  period_granted: number;
  /** Token gói còn lại chưa dùng */
  period_remaining: number;
  /** Token hồi được cấp trong ngày hôm nay (giờ Hà Nội) */
  regen_today: number;
  /** Token hồi đã được cấp từ đầu kỳ */
  regen_period_total: number;
  next_regen_at: string;
}

export interface TokenBreakdown {
  /** Tổng token có thể dùng ngay (token gói + token nạp thêm) */
  balance: number;
  /** Token nạp thêm, không hết hạn */
  permanent: number;
  plan: PlanBreakdown | null;
}

export interface TokenLedgerEntry {
  id: string;
  delta: number;
  balance_after: number;
  reason: string;
  created_at: string;
}

const LEDGER_LABEL: Record<string, string> = {
  order_payment: 'Nạp token',
  plan_regen: 'Hồi token hằng ngày',
  expired: 'Token hết hạn',
  job_creation: 'Tạo tác vụ',
  job_cancelled: 'Hủy tác vụ (hoàn token)',
  film_charge: 'Dựng phim lookbook',
  film_refund: 'Hoàn token dựng phim lỗi',
};

const LEDGER_LABEL_EN: Record<string, string> = {
  order_payment: 'Token top-up',
  plan_regen: 'Daily token regeneration',
  expired: 'Tokens expired',
  job_creation: 'Job created',
  job_cancelled: 'Job cancelled (tokens refunded)',
  film_charge: 'Lookbook film rendering',
  film_refund: 'Refund for failed film rendering',
};

export function ledgerLabel(reason: string, locale: Locale = 'vi'): string {
  if (locale !== 'vi') {
    if (LEDGER_LABEL_EN[reason]) return LEDGER_LABEL_EN[reason];
    if (reason.startsWith('job_')) return 'Refund for a failed job';
    return reason;
  }
  if (LEDGER_LABEL[reason]) return LEDGER_LABEL[reason];
  if (reason.startsWith('job_')) return 'Hoàn token tác vụ lỗi';
  return reason;
}

/** Kiểm tra dữ liệu từ máy chủ trước khi đưa vào giao diện hoặc bộ nhớ tạm. */
export function isTokenBreakdown(v: unknown): v is TokenBreakdown {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return typeof o.balance === 'number' && Number.isFinite(o.balance) && typeof o.permanent === 'number';
}
