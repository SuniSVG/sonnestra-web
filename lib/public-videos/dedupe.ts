import { createHmac } from 'node:crypto';

/**
 * Khử trùng lặp lượt xem. Chỉ dùng phía server.
 * Cửa sổ 3 giờ được hàm record_public_video_view (migration 031) thực thi trong DB.
 */
export const VIEW_DEDUPE_WINDOW_HOURS = 3;

/**
 * Khóa ẩn danh cho khách chưa đăng nhập: HMAC của IP và trình duyệt.
 * Không lưu IP thô, và không đoán ngược được IP nếu không có khóa bí mật.
 */
export function visitorKeyFor(ip: string, userAgent: string, secret: string): string {
  return createHmac('sha256', secret).update(`${ip}|${userAgent}`).digest('hex');
}

/**
 * Lấy IP của người gọi. Ưu tiên header do Netlify đặt (không bị giả mạo qua chuỗi proxy),
 * sau đó đến X-Forwarded-For (lấy địa chỉ đầu tiên).
 */
export function clientIp(headers: Headers): string {
  const netlify = headers.get('x-nf-client-connection-ip')?.trim();
  if (netlify) return netlify;
  const fwd = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return fwd || 'unknown';
}
