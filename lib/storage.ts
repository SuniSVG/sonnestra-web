import path from 'path';
import crypto from 'crypto';

/**
 * WEB (Netlify) — chỉ KÝ link tới media server trên VPS.
 * Web không đọc/ghi file video. Việc ghi file do worker trên VPS đảm nhiệm.
 * Kiểm tra chữ ký do nginx trên VPS thực hiện (secure_link_md5).
 */

const TTL_SECONDS = 600;

export function getStorageSecret(): string {
  const secret = process.env.STORAGE_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('STORAGE_SECRET thiếu hoặc quá ngắn (tối thiểu 32 ký tự)');
  }
  return secret;
}

/** Tạo URL có chữ ký, hết hạn sau 10 phút. Trả về URL tuyệt đối tới media server. */
export function generateMediaUrl(outputKey: string): string {
  const base = process.env.MEDIA_BASE_URL;
  if (!base) throw new Error('MEDIA_BASE_URL chưa được cấu hình');

  const filename = path.basename(outputKey);
  const uri = `/videos/${filename}`;
  const expires = Math.floor(Date.now() / 1000) + TTL_SECONDS;

  // nginx secure_link_md5 yêu cầu: md5(expires + uri + secret), mã hóa base64url, KHÔNG có dấu "="
  // (không dùng hex). Xem deploy/nginx/sonnestra-media.conf bên VPS.
  const md5 = crypto
    .createHash('md5')
    .update(`${expires}${uri}${getStorageSecret()}`)
    .digest('base64url');

  return `${base.replace(/\/$/, '')}${uri}?md5=${md5}&expires=${expires}`;
}
