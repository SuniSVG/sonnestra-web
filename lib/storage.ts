import crypto from 'crypto';

/**
 * WEB (Netlify) — chỉ KÝ link tới media server trên VPS.
 * Web không đọc/ghi file video. Việc ghi file do worker trên VPS đảm nhiệm.
 * Kiểm tra chữ ký do nginx trên VPS thực hiện (secure_link_md5).
 *
 * Hai dạng output_key được hỗ trợ:
 *   - phẳng (video cũ):          "<jobId>.mp4"             → /videos/<jobId>.mp4
 *   - theo người dùng (mới):     "<ownerId>/<jobId>.mp4"   → /videos/<ownerId>/<jobId>.mp4
 *   - clip nền UGC:              "<ownerId>/ugc-<...>.mp4" → /ugc/<ownerId>/ugc-<...>.mp4
 * Nginx ký theo $uri nên URI phải đúng từng đoạn đường dẫn trên đĩa.
 */

const TTL_SECONDS = 600;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FILE_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,120}\.(mp4|png|jpg|webp)$/;

export function getStorageSecret(): string {
  const secret = process.env.STORAGE_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('STORAGE_SECRET thiếu hoặc quá ngắn (tối thiểu 32 ký tự)');
  }
  return secret;
}

/**
 * Chuyển output_key thành URI trên media server. Ném lỗi nếu key không an toàn.
 * Chỉ chấp nhận đúng hai dạng: "<file>" hoặc "<uuid>/<file>". Không có "..", không có dấu "/" thừa.
 */
export function mediaUriFor(outputKey: string): string {
  const parts = String(outputKey || '').split('/');
  if (parts.length === 1 && FILE_RE.test(parts[0])) {
    return `/videos/${parts[0]}`;
  }
  if (parts.length === 2 && UUID_RE.test(parts[0]) && FILE_RE.test(parts[1])) {
    // Clip UGC có tiền tố "ugc-" được phục vụ từ /ugc/, còn lại thuộc /videos/
    const root = parts[1].startsWith('ugc-') ? 'ugc' : 'videos';
    return `/${root}/${parts[0]}/${parts[1]}`;
  }
  throw new Error('output_key không hợp lệ');
}

/** Tạo URL có chữ ký, hết hạn sau 10 phút. Trả về URL tuyệt đối tới media server. */
export function generateMediaUrl(outputKey: string, nowSeconds: number = Math.floor(Date.now() / 1000)): string {
  const base = process.env.MEDIA_BASE_URL;
  if (!base) throw new Error('MEDIA_BASE_URL chưa được cấu hình');

  const uri = mediaUriFor(outputKey);
  const expires = nowSeconds + TTL_SECONDS;

  // nginx secure_link_md5 yêu cầu: md5(expires + uri + secret), mã hóa base64url, KHÔNG có dấu "="
  // (không dùng hex). Xem deploy/nginx/sonnestra-media.conf bên VPS.
  const md5 = crypto
    .createHash('md5')
    .update(`${expires}${uri}${getStorageSecret()}`)
    .digest('base64url');

  return `${base.replace(/\/$/, '')}${uri}?md5=${md5}&expires=${expires}`;
}
