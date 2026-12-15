import type { PlanBreakdown } from './types';
import type { Locale } from '@/lib/i18n/config';

/**
 * Logic hiển thị khối token trên thanh điều hướng. Thuần (không React, không DOM) để kiểm thử được.
 *
 * Số dư tổng = token gói còn lại + token nạp thêm (không hết hạn). Thanh tiến độ chỉ theo dõi
 * token gói, so với tổng token gói dự kiến trong kỳ.
 */

const vi = (n: number) => Math.max(0, Math.round(n)).toLocaleString('vi-VN');
const en_ = (n: number) => Math.max(0, Math.round(n)).toLocaleString('en-US');

/** Tổng dùng làm mẫu số: không nhỏ hơn số đang còn, để thanh không vượt quá 100%. */
export function planCapacity(plan: Pick<PlanBreakdown, 'planned_total' | 'period_granted' | 'period_remaining'>): number {
  return Math.max(plan.planned_total, plan.period_granted, plan.period_remaining, 0);
}

/** Phần trăm token gói còn lại, làm tròn và giới hạn trong [0, 100]. */
export function planPercent(plan: Pick<PlanBreakdown, 'planned_total' | 'period_granted' | 'period_remaining'>): number {
  const cap = planCapacity(plan);
  if (cap <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((plan.period_remaining / cap) * 100)));
}

export interface TokenMeterModel {
  /** Dòng chi tiết: "Gói 67/1.100 · Nạp 0", hoặc "Nạp 67" khi chưa có gói. */
  detail: string;
  /** Phần trăm token gói còn lại, null khi chưa có gói. */
  percent: number | null;
  /** Nội dung gợi ý khi rê chuột / đọc bằng công cụ hỗ trợ. */
  tooltip: string;
}

/**
 * permanent = null khi chưa có chi tiết từ máy chủ (chỉ có số dư tạm từ trang): không hiện
 * dòng chi tiết để tránh hiển thị số 0 sai.
 * locale khác 'vi' (en, zh): trả về nội dung tiếng Anh. Mặc định là tiếng Việt (giữ nguyên hành vi cũ).
 */
export function tokenMeterModel(
  balance: number,
  plan: PlanBreakdown | null,
  permanent: number | null,
  locale: Locale = 'vi'
): TokenMeterModel {
  const f = locale !== 'vi' ? en_ : vi;
  if (!plan) {
    return locale !== 'vi'
      ? {
          detail: permanent === null ? '' : `Top-up ${f(permanent)}`,
          percent: null,
          tooltip: 'No membership plan yet. Click to view plans.',
        }
      : {
          detail: permanent === null ? '' : `Nạp thêm ${f(permanent)}`,
          percent: null,
          tooltip: 'Chưa có gói thành viên. Nhấn để xem gói.',
        };
  }
  const cap = planCapacity(plan);
  const percent = planPercent(plan);
  if (locale !== 'vi') {
    const top = permanent === null ? '' : ` · Top-up ${f(permanent)}`;
    return {
      detail: `Plan ${f(plan.period_remaining)}/${f(cap)}${top}`,
      percent,
      tooltip:
        `Balance ${f(balance)} tokens` +
        (permanent === null ? '' : ` = plan ${f(plan.period_remaining)} + top-up ${f(permanent)}`) +
        `. ${plan.name}: ${plan.days_left} days left · regenerated today +${f(plan.regen_today)}.`,
    };
  }
  const nap = permanent === null ? '' : ` · Nạp ${f(permanent)}`;
  return {
    detail: `Gói ${f(plan.period_remaining)}/${f(cap)}${nap}`,
    percent,
    tooltip:
      `Số dư ${f(balance)} token` +
      (permanent === null ? '' : ` = gói ${f(plan.period_remaining)} + nạp thêm ${f(permanent)}`) +
      `. ${plan.name}: còn ${plan.days_left} ngày · hồi hôm nay +${f(plan.regen_today)}.`,
  };
}
