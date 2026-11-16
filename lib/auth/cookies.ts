import { SUPABASE_AUTH_COOKIE } from '../supabase/config';

/**
 * Supabase SSR có thể tách cookie phiên thành nhiều phần: "sn-auth", "sn-auth.0", "sn-auth.1"...
 * Hàm này chỉ kiểm tra có cookie phiên hay không, không xác thực token và không gọi mạng.
 * Dùng trong middleware để chuyển hướng nhanh. Việc xác thực thật vẫn do API và AuthGate đảm nhiệm.
 */
export function hasAuthCookie(cookieNames: readonly string[]): boolean {
  return cookieNames.some((name) => name === SUPABASE_AUTH_COOKIE || name.startsWith(`${SUPABASE_AUTH_COOKIE}.`));
}
