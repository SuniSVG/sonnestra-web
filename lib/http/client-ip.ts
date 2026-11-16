/**
 * Địa chỉ IP của người gọi, dùng để giới hạn nhập sai theo IP.
 * Netlify gắn x-nf-client-connection-ip (đáng tin vì do proxy đặt). Nếu không có thì lấy
 * phần tử đầu của x-forwarded-for. Trả null khi không xác định được: lúc đó chỉ áp giới hạn theo tài khoản.
 */
export function clientIp(headers: { get(name: string): string | null }): string | null {
  const raw =
    headers.get('x-nf-client-connection-ip') ??
    headers.get('x-forwarded-for')?.split(',')[0] ??
    headers.get('x-real-ip');
  const ip = raw?.trim();
  if (!ip || ip.length > 64 || !/^[0-9a-fA-F:.]+$/.test(ip)) return null;
  return ip;
}
