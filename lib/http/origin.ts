/**
 * Lấy địa chỉ công khai mà người dùng đang mở (ví dụ https://sonnestra.io.vn).
 * Sau proxy của Netlify, req.url có thể là địa chỉ nội bộ, nên ưu tiên header x-forwarded-*.
 */
export function publicOrigin(req: { headers: Headers; url: string }): string {
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0].trim();
  const host = forwardedHost || req.headers.get('host')?.split(',')[0].trim();
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0].trim() || 'https';

  if (host && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
    return `${proto}://${host}`;
  }
  return new URL(req.url).origin;
}
