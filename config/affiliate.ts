/**
 * Affiliate Ads: người trong ảnh tải lên nói kịch bản (Pika H3 Flex).
 * Hằng số phải khớp với phần xử lý phía VPS (chưa có). Server vẫn tự tính lại giá,
 * client chỉ dùng số này để hiển thị ước lượng.
 */

export type FirstModelVoiceMode = 'vieneu' | 'pika';
export type FirstModelSplit = 'voice' | 'comma';
export type FirstModelAspect = '9:16' | '16:9' | '1:1';

export const FM_MIN_SEC = 5;
export const FM_MAX_SEC = 75;
export const FM_STEP_SEC = 5;
export const FM_SEG_SEC = 5;
export const FM_MAX_SCRIPT_CHARS = 1500;
/** Giả định tốc độ nói. CẦN ĐO LẠI bằng VieNeu. */
export const FM_SYLLABLES_PER_SEC = 3.5;
export const FM_TOKENS_PER_SEG = 10;
export const FM_DEFAULT_VOICE = 'Hải Đăng';
export const FM_DEFAULT_ASPECT: FirstModelAspect = '9:16';
export const FM_ASPECTS: FirstModelAspect[] = ['9:16', '16:9', '1:1'];
export const FM_MAX_IMAGE_MB = 10;
export const FM_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Token cho một thời lượng (server tính lại khi tạo job). */
export function affiliateTokenCost(seconds: number): number {
  return Math.ceil(seconds / FM_SEG_SEC - 1e-9) * FM_TOKENS_PER_SEG;
}

/** Số giây nói ước lượng theo số từ (tiếng Việt viết chuẩn: mỗi từ là một âm tiết). */
export function estimateSpeechSeconds(script: string): number {
  const words = script.trim().split(/\s+/).filter(Boolean).length;
  return Math.round((words / FM_SYLLABLES_PER_SEC) * 10) / 10;
}

export function durationOptions(): number[] {
  const out: number[] = [];
  for (let s = FM_MIN_SEC; s <= FM_MAX_SEC; s += FM_STEP_SEC) out.push(s);
  return out;
}
