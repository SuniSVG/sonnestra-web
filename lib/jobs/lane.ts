/**
 * Làn xử lý (lane) phía web. Phải khớp với worker/lane.ts trên VPS: job Minimal Ads dựng bằng Remotion
 * chỉ chạy MINIMAL_ADS_CONCURRENCY job cùng lúc (mặc định 1) để tránh hết RAM.
 */
export const MINIMAL_ADS_KIND = 'minimal_ads';
/** Dịch phụ đề video. Phải khớp TRANSLATE_KIND trong worker/lane.ts trên VPS. */
export const TRANSLATE_KIND = 'video_translate';

/** Tải nguồn (miễn phí). Một hàng chờ chung cho toàn hệ thống. Phải khớp SOURCE_KIND trong worker/lane.ts trên VPS. */
export const SOURCE_KIND = 'source';

export type LaneName = 'minimal_ads' | 'video_translate' | 'source';

export function laneOf(kind: string | null | undefined): LaneName | null {
  if (kind === MINIMAL_ADS_KIND) return 'minimal_ads';
  if (kind === TRANSLATE_KIND) return 'video_translate';
  if (kind === SOURCE_KIND) return 'source';
  return null;
}

/** Giới hạn job cùng lúc của làn, trong khoảng 1 đến 4. Đọc cùng biến môi trường với worker. */
export function laneLimit(lane: LaneName, env: Record<string, string | undefined> = process.env): number {
  if (lane === 'minimal_ads') return Math.min(4, Math.max(1, Number(env.MINIMAL_ADS_CONCURRENCY) || 1));
  if (lane === 'source') return Math.min(4, Math.max(1, Number(env.SOURCE_CONCURRENCY) || 1));
  return 1; // video_translate: luôn 1 job cùng lúc
}

/**
 * Số job đứng trước một job đang queued, tính theo làn.
 * @param runningInLane job của làn đang chạy
 * @param queuedAhead job queued của làn được tạo trước job này
 * Job này chỉ bắt đầu khi có slot trống, nên job đang chạy chiếm slot trước.
 */
export function aheadInLane(input: { runningInLane: number; queuedAhead: number; limit: number }): number {
  const busyAhead = Math.max(0, input.runningInLane - input.limit + 1);
  return input.queuedAhead + busyAhead;
}
