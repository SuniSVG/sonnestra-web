/**
 * Chính sách tải nguồn (kind "source"). Dùng chung cho web và kiểm tra lại ở VPS.
 * Chỉ chấp nhận https và đúng các tên miền trong allowlist. Nền tảng được suy ra từ URL ở máy chủ,
 * không tin giá trị do trình duyệt gửi lên.
 */

export const SOURCE_PLATFORMS = ['youtube', 'bilibili', 'tiktok', 'douyin'] as const;
export type SourcePlatform = (typeof SOURCE_PLATFORMS)[number];

export const SOURCE_HOSTS: Record<SourcePlatform, readonly string[]> = {
  youtube: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'],
  bilibili: ['bilibili.com', 'www.bilibili.com', 'm.bilibili.com', 'b23.tv'],
  tiktok: ['tiktok.com', 'www.tiktok.com', 'm.tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'],
  douyin: ['douyin.com', 'www.douyin.com', 'v.douyin.com'],
};

/** Giới hạn cho một job: video dài hơn hoặc nặng hơn thì bị từ chối. */
export const SOURCE_MAX_SECONDS = 600;
export const SOURCE_MAX_BYTES = 150 * 1024 * 1024;

export const SOURCE_QUALITIES = ['720p', '1080p', 'audio'] as const;
export type SourceQuality = (typeof SOURCE_QUALITIES)[number];

/** Tải nguồn miễn phí. Thay cho việc trừ credit là hàng chờ chung và giới hạn chống lạm dụng bên dưới. */
export const SOURCE_FREE = true;
export const SOURCE_MAX_ACTIVE_PER_USER = 2;
export const SOURCE_MAX_PER_DAY = 20;

export function sourceCreditCost(_quality: SourceQuality): number {
  return SOURCE_FREE ? 0 : 2;
}

/** Nhận diện nền tảng từ URL. Trả về null nếu URL không hợp lệ hoặc không thuộc allowlist. */
export function detectSourcePlatform(raw: string): SourcePlatform | null {
  // Từ chối URL có khoảng trắng hoặc ký tự điều khiển: đó là dấu hiệu nhập sai hoặc chèn lệnh.
  if (/[\s\u0000-\u001f\u007f]/.test(raw)) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  if (url.port && url.port !== '443') return null;
  const host = url.hostname.toLowerCase();
  for (const platform of SOURCE_PLATFORMS) {
    if (SOURCE_HOSTS[platform].includes(host)) return platform;
  }
  return null;
}
