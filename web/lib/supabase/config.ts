/**
 * Cấu hình dùng chung cho Supabase phía trình duyệt và máy chủ.
 * - Tên cookie cố định: không phụ thuộc hostname của Supabase, nên không lộ tên dự án trong cookie.
 * - Trình duyệt gọi Auth qua đường dẫn cùng domain (/_sb), Next.js chuyển tiếp tới Supabase.
 *   Nhờ vậy khi đăng nhập, mọi yêu cầu xác thực đều đi qua sonnestra.io.vn.
 */
export const SUPABASE_AUTH_COOKIE = 'sn-auth';
export const SUPABASE_PROXY_PATH = '/_sb';
/**
 * Domain của cookie đăng nhập, ví dụ .sonnestra.io.vn để phiên đăng nhập dùng chung
 * giữa sonnestra.io.vn và chat.sonnestra.io.vn. Không đặt thì cookie chỉ dùng cho host hiện tại.
 */
export const AUTH_COOKIE_DOMAIN = process.env.NEXT_PUBLIC_AUTH_COOKIE_DOMAIN || undefined;
