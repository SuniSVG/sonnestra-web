import { createBrowserClient } from '@supabase/ssr';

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
  // Tắt tự đổi code trên URL: code PKCE chỉ được đổi một lần, do /auth/confirm xử lý.
  return createBrowserClient(url, key, { auth: { detectSessionInUrl: false } });
}
