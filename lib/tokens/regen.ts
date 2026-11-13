import type { PlanBreakdown } from './types';

/**
 * Theo dõi token hồi đã được báo cho người dùng, để thông báo đúng một lần cho mỗi đợt hồi.
 * Mốc lưu là tổng token hồi đã cấp trong kỳ hiện tại (regen_period_total, chỉ tăng trong một kỳ).
 */

export interface RegenSeen {
  userId: string;
  expiresAt: string;
  total: number;
}

/**
 * So sánh tổng token hồi hiện tại với mốc đã thấy.
 * - Lần đầu thấy tài khoản: chỉ ghi mốc, không báo (tránh báo lại toàn bộ lịch sử khi vừa triển khai).
 * - Kỳ gói mới (hoặc gói vừa mua): mọi token hồi là mới, nên báo toàn bộ phần đã cấp.
 * - Cùng kỳ: báo phần chênh lệch so với mốc.
 */
export function regenGain(
  prev: RegenSeen | null,
  userId: string,
  plan: PlanBreakdown | null,
): { gain: number; next: RegenSeen | null } {
  if (!plan) return { gain: 0, next: prev };
  const total = plan.regen_period_total;
  const next: RegenSeen = { userId, expiresAt: plan.expires_at, total };
  if (!prev || prev.userId !== userId) return { gain: 0, next };
  if (prev.expiresAt !== plan.expires_at) return { gain: total, next };
  return { gain: Math.max(0, total - prev.total), next };
}

const KEY = 'sonnestra:regen-seen:v1';

function storage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readRegenSeen(): RegenSeen | null {
  const ls = storage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<RegenSeen>;
    if (
      typeof v.userId !== 'string' ||
      typeof v.expiresAt !== 'string' ||
      typeof v.total !== 'number'
    ) {
      return null;
    }
    return { userId: v.userId, expiresAt: v.expiresAt, total: v.total };
  } catch {
    ls.removeItem(KEY);
    return null;
  }
}

export function writeRegenSeen(seen: RegenSeen): void {
  const ls = storage();
  if (!ls) return;
  try {
    ls.setItem(KEY, JSON.stringify(seen));
  } catch {
    // bị chặn hoặc hết dung lượng: bỏ qua, lần sau sẽ báo bù
  }
}
