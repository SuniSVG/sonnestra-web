/**
 * Đơn giá credit theo giây cho từng model video.
 * Artes 1.0 (Omni): 5 credit/giây. Artes 1.0 Lite (Veo 3.1 Lite): 2 credit/giây.
 * Model ảnh chưa có đơn giá nên trả về null.
 */
export const CREDIT_PER_SECOND: Record<string, number> = {
  'omni-flash': 5,
  'veo-3.1-lite': 2,
};

/**
 * Tính số credit cho một yêu cầu video.
 * Trả về null khi model không có đơn giá (ví dụ model ảnh) hoặc thời lượng không hợp lệ.
 */
export function estimateCredit(model: string, durationSeconds: number): number | null {
  const rate = CREDIT_PER_SECOND[model];
  if (rate === undefined) return null;
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return null;
  return rate * durationSeconds;
}
