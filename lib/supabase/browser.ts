import { createBrowserClient } from '@supabase/ssr';
import { authCookieOptions, SUPABASE_PROXY_PATH } from './config';

/**
 * Supabase client chạy trong trình duyệt (dùng publishable key, an toàn để lộ).
 * Lưu ý: NEXT_PUBLIC_* được nhúng vào code lúc BUILD. Thiếu biến lúc build thì giá trị sẽ rỗng.
 */
export function createSupabaseBrowserClient() {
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
  return createBrowserClient(authUrl, key, {
    auth: { detectSessionInUrl: false },
    cookieOptions: authCookieOptions(typeof window !== 'undefined' && window.location.protocol === 'https:'),
  });
}

/**
 * Client chỉ dùng để tải file lên Storage bằng signed URL.
 * Đi thẳng tới Supabase: tải file qua proxy của Netlify sẽ bị giới hạn kích thước body.
 */
export function createSupabaseStorageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Thiếu cấu hình Supabase lúc build.');
  // isSingleton: false là BẮT BUỘC. createBrowserClient mặc định trả về MỘT client dùng chung trong trình duyệt;
  // nếu client Auth (đi qua /_sb) đã được tạo trước đó thì hàm này sẽ nhận lại chính nó, và ảnh bị tải qua
  // proxy Netlify (lỗi 413) thay vì đi thẳng tới Supabase.
  return createBrowserClient(url, key, {
    isSingleton: false,
    auth: { detectSessionInUrl: false, persistSession: false, autoRefreshToken: false },
  });
}
