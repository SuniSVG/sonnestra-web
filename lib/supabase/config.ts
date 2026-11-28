/**
 * Cấu hình dùng chung cho Supabase phía trình duyệt và máy chủ.
 * - Tên cookie cố định: không phụ thuộc hostname của Supabase, nên không lộ tên dự án trong cookie.
 * - Trình duyệt gọi Auth qua đường dẫn cùng domain (/_sb), Next.js chuyển tiếp tới Supabase.
 *   Nhờ vậy khi đăng nhập, mọi yêu cầu xác thực đều đi qua sonnestra.io.vn.
 */
export const SUPABASE_AUTH_COOKIE = 'sn-auth';
export const SUPABASE_PROXY_PATH = '/_sb';

/**
 * Tuỳ chọn cookie phiên dùng chung cho trình duyệt, server và /auth/confirm.
 * - secure: chỉ gửi cookie qua HTTPS, để token không lộ nếu ai đó mở http:// trên mạng không tin cậy.
 *   Chỉ bật khi kết nối thật sự là HTTPS, vì cookie Secure bị trình duyệt từ chối trên http://
 *   (ví dụ chạy `next start` bằng HTTP ở máy local sẽ không đăng nhập được nếu bật bừa).
 * - HttpOnly vẫn tắt: createBrowserClient của Supabase cần đọc cookie bằng JavaScript.
 */
export function authCookieOptions(isHttps: boolean) {
  return { name: SUPABASE_AUTH_COOKIE, secure: isHttps };
}
