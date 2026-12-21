/**
 * Tên miền dành riêng cho ứng dụng Artes Chat.
 * Đặt ở đây để middleware và các trang dùng chung một nguồn.
 */
export const CHAT_HOST = 'chat.sonnestra.io.vn';

/**
 * Kiểm tra request có đang mở qua tên miền chat hay không.
 * Sau proxy của Netlify, host thật nằm trong x-forwarded-host, nên ưu tiên header đó.
 */
export function isChatHost(headers: Headers): boolean {
  const raw = headers.get('x-forwarded-host') ?? headers.get('host') ?? '';
  const host = raw.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
  return host === CHAT_HOST;
}
