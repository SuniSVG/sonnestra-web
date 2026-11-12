import { createBrowserClient } from '@supabase/ssr';

/** Supabase client chạy trong trình duyệt (dùng publishable key, an toàn để lộ). */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}
