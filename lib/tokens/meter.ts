import type { PlanBreakdown } from './types';

/**
 * Logic hiển thị khối token trên thanh điều hướng. Thuần (không React, không DOM) để kiểm thử được.
 *
 * Số dư tổng = token gói còn lại + token nạp thêm (không hết hạn). Thanh tiến độ chỉ theo dõi
 * token gói, so với tổng token gói dự kiến trong kỳ.
 */

const vi = (n: number) => Math.max(0, Math.round(n)).toLocaleString('vi-VN');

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
 */
export function tokenMeterModel(balance: number, plan: PlanBreakdown | null, permanent: number | null): TokenMeterModel {
  if (!plan) {
    return {
      detail: permanent === null ? '' : `Nạp thêm ${vi(permanent)}`,
      percent: null,
      tooltip: 'Chưa có gói thành viên. Nhấn để xem gói.',
    };
  }
  const cap = planCapacity(plan);
  const percent = planPercent(plan);
  const nap = permanent === null ? '' : ` · Nạp ${vi(permanent)}`;
  return {
    detail: `Gói ${vi(plan.period_remaining)}/${vi(cap)}${nap}`,
    percent,
    tooltip:
      `Số dư ${vi(balance)} token` +
      (permanent === null ? '' : ` = gói ${vi(plan.period_remaining)} + nạp thêm ${vi(permanent)}`) +
      `. ${plan.name}: còn ${plan.days_left} ngày · hồi hôm nay +${vi(plan.regen_today)}.`,
  };
}
