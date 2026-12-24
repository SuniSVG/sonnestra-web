import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AUTH_COOKIE_DOMAIN, SUPABASE_AUTH_COOKIE, SUPABASE_PROXY_PATH } from './config';
import { AUTH_COOKIE_FLAGS } from './session';
import { isSecondaryAuthHostname } from './host';

/**
 * Supabase client chạy trong trình duyệt (dùng publishable key, an toàn để lộ).
 * Lưu ý: NEXT_PUBLIC_* được nhúng vào code lúc BUILD. Thiếu biến lúc build thì giá trị sẽ rỗng.
 */
let browserClient: SupabaseClient | null = null;

/**
 * Trả về MỘT client duy nhất cho cả trang. Nhiều instance cùng tự làm mới một refresh token
 * sẽ gây lỗi refresh_token_already_used, nên mọi nơi phải dùng chung instance này.
 */
export function createSupabaseBrowserClient() {
  if (browserClient) return browserClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      'Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY lúc build. ' +
        'Kiểm tra tên biến trên Netlify rồi Clear cache and deploy.'
    );
  }
  // Auth đi qua đường dẫn cùng domain để không lộ địa chỉ Supabase khi đăng nhập.
  const authUrl = typeof window !== 'undefined' ? `${window.location.origin}${SUPABASE_PROXY_PATH}` : url;
  // Tắt tự đổi code trên URL: code PKCE chỉ được đổi một lần, do /auth/confirm xử lý.
  browserClient = createBrowserClient(authUrl, key, {
    // Tên miền phụ không tự làm mới token, chỉ đọc cookie do tên miền chính cập nhật
    auth: {
      detectSessionInUrl: false,
      autoRefreshToken: !isSecondaryAuthHostname(typeof window !== 'undefined' ? window.location.hostname : ''),
      persistSession: true,
    },
    cookieOptions: { name: SUPABASE_AUTH_COOKIE, domain: AUTH_COOKIE_DOMAIN, ...AUTH_COOKIE_FLAGS },
  });
  return browserClient;
}

/** Có cookie đăng nhập trên trình duyệt hay không (kể cả cookie bị chia nhỏ). */
export function hasAuthCookie(): boolean {
  if (typeof document === 'undefined') return false;
  const pattern = new RegExp(`(^|;\\s*)${SUPABASE_AUTH_COOKIE}(\\.\\d+)?=`);
  return pattern.test(document.cookie);
}

/**
 * Client chỉ dùng để tải file lên Storage bằng signed URL.
 * Đi thẳng tới Supabase: tải file qua proxy của Netlify sẽ bị giới hạn kích thước body.
 */
export function createSupabaseStorageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Thiếu cấu hình Supabase lúc build.');
  return createBrowserClient(url, key, {
    auth: { detectSessionInUrl: false, persistSession: false, autoRefreshToken: false },
  });
}
