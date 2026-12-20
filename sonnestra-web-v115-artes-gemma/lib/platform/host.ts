/**
 * Tên miền dành riêng cho trang Platform.
 * Đặt ở đây để middleware và trang Platform dùng chung một nguồn.
 */
export const PLATFORM_HOST = 'platform.sonnestra.io.vn';

/**
 * Kiểm tra request có đang mở qua tên miền Platform hay không.
 * Sau proxy của Netlify, host thật nằm trong x-forwarded-host, nên ưu tiên header đó.
 */
export function isPlatformHost(headers: Headers): boolean {
  const raw = headers.get('x-forwarded-host') ?? headers.get('host') ?? '';
  const host = raw.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
  return host === PLATFORM_HOST;
}
