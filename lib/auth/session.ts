import { NextRequest } from 'next/server';
import { createSupabaseServerClient, getSupabaseAdmin } from '../supabase/server';
import { isAdminEmail } from '../env';

export interface SessionUser {
  id: string;
  email: string;
  role: 'customer' | 'admin';
}

/**
 * Lấy thông tin người dùng đã xác thực từ phiên làm việc Cookie của Supabase.
 * KHÔNG bao giờ tin cậy header x-user-id từ client.
 */
export async function getSessionUser(req?: NextRequest): Promise<SessionUser | null> {
  try {
    // 1. Thử lấy người dùng qua Supabase SSR Server Client (đọc cookies tự động)
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();

    if (user && !error) {
      const adminClient = getSupabaseAdmin();
      const { data: profile } = await adminClient
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      const role: 'customer' | 'admin' =
        profile?.role === 'admin' || (!!user.email_confirmed_at && isAdminEmail(user.email)) ? 'admin' : 'customer';

      return {
        id: user.id,
        email: user.email || '',
        role,
      };
    }

    // 2. Nếu có NextRequest và có Authorization Bearer header (cho API client / Worker)
    if (req) {
      const authHeader = req.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7).trim();
        const adminClient = getSupabaseAdmin();
        const { data: { user: tokenUser }, error: tokenErr } = await adminClient.auth.getUser(token);

        if (tokenUser && !tokenErr) {
          const { data: profile } = await adminClient
            .from('profiles')
            .select('role')
            .eq('id', tokenUser.id)
            .single();

          const role: 'customer' | 'admin' =
            profile?.role === 'admin' || (!!tokenUser.email_confirmed_at && isAdminEmail(tokenUser.email)) ? 'admin' : 'customer';

          return {
            id: tokenUser.id,
            email: tokenUser.email || '',
            role,
          };
        }
      }
    }

    return null;
  } catch (err) {
    console.warn('[Session Auth Warning]', err);
    return null;
  }
}
