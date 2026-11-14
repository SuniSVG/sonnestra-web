import { UGC_RUN_START_FEE, ugcCreditCost } from '../../config/pricing';

/**
 * Tính token cho lượt chạy UGC. Thuần, không phụ thuộc máy chủ: dùng ở cả giao diện (ước tính)
 * và API (tính lại để không tin giá từ trình duyệt).
 */

export interface UgcEstimateItem {
  durationSec: number;
}

export interface UgcEstimate {
  startFee: number;
  videoCosts: number[];
  total: number;
}

export function ugcVideoCost(durationSec: number): number {
  return ugcCreditCost(durationSec);
}

export function estimateUgcRun(items: UgcEstimateItem[]): UgcEstimate {
  const videoCosts = items.map((i) => ugcVideoCost(i.durationSec));
  const total = UGC_RUN_START_FEE + videoCosts.reduce((s, c) => s + c, 0);
  return { startFee: UGC_RUN_START_FEE, videoCosts, total };
}
