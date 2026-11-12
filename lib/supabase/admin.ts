import { createClient } from '@supabase/supabase-js';

/**
 * Server-only Supabase Admin Client using Service Role Key.
 * Dùng độc quyền trên server cho RPC tài chính, Webhook SePay và quản trị database.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error('Thiếu cấu hình Supabase: NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SECRET_KEY chưa được thiết lập');
  }
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
