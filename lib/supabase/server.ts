import { createClient } from '@supabase/supabase-js';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { env, isAdminEmail } from '../env';
import { AUTH_COOKIE_DOMAIN, SUPABASE_AUTH_COOKIE } from './config';
import type { UserProfile } from '../types';

/**
 * Server-only Supabase client using Service Role key
 * Used exclusively for administrative database queries, atomic RPC calls and webhook handling.
 */
export function getSupabaseAdmin() {
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Creates a server Supabase client bound to Next.js cookie store for authenticated users
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: { name: SUPABASE_AUTH_COOKIE, domain: AUTH_COOKIE_DOMAIN },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Can be ignored if called from Server Component
          }
        },
      },
    }
  );
}

export interface AuthContext {
  id: string;
  email: string;
  role: 'customer' | 'admin';
  emailConfirmed: boolean;
}

/**
 * Extracts and strictly verifies the authenticated user from Supabase session token or cookies.
 * NEVER trusts unverified client headers like x-user-id.
 */
export async function getServerAuthUser(req: NextRequest): Promise<AuthContext | null> {
  let user: { id: string; email?: string | null; email_confirmed_at?: string | null } | null = null;

  // 1. Client API gửi Bearer token (tùy chọn)
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    const { data, error } = await getSupabaseAdmin().auth.getUser(token);
    if (!error && data.user) user = data.user;
  } else {
    // 2. Trình duyệt: session nằm trong cookie do Supabase đặt (đúng định dạng, kể cả cookie chia nhỏ)
    const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
      cookieOptions: { name: SUPABASE_AUTH_COOKIE, domain: AUTH_COOKIE_DOMAIN },
      cookies: {
        getAll: () => req.cookies.getAll(),
        // Route API chỉ đọc. Làm mới token do trình duyệt đảm nhiệm.
        setAll: () => {},
      },
    });
    const { data, error } = await supabase.auth.getUser();
    if (!error && data.user) user = data.user;
  }

  if (!user) return null;

  // 3. Quyền lấy từ bảng profiles (đã xác thực phía server)
  const { data: profile } = await getSupabaseAdmin()
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  const role: 'customer' | 'admin' =
    profile?.role === 'admin' || isAdminEmail(user.email) ? 'admin' : 'customer';

  return { id: user.id, email: user.email || '', role, emailConfirmed: !!user.email_confirmed_at };
}

/**
 * Requires verified user session. Returns 401 response if unauthenticated.
 */
export async function requireServerUser(
  req: NextRequest
): Promise<{ user: AuthContext } | { response: NextResponse }> {
  const user = await getServerAuthUser(req);
  if (!user) {
    return {
      response: NextResponse.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Yêu cầu đăng nhập để tiếp tục. Vui lòng đăng nhập vào tài khoản của bạn.',
          },
        },
        { status: 401 }
      ),
    };
  }
  return { user };
}

/**
 * Requires verified ADMIN session. Verifies role in database, returns 403 if forbidden.
 */
export async function requireServerAdmin(
  req: NextRequest
): Promise<{ user: AuthContext } | { response: NextResponse }> {
  const authResult = await requireServerUser(req);
  if ('response' in authResult) {
    return authResult;
  }

  const { user } = authResult;
  if (user.role !== 'admin') {
    return {
      response: NextResponse.json(
        {
          error: {
            code: 'FORBIDDEN',
            message: 'Truy cập bị từ chối: Tài khoản của bạn không có quyền Quản trị viên (Admin).',
          },
        },
        { status: 403 }
      ),
    };
  }

  return { user };
}

/**
 * Kiểm tra quyền admin cho trang (server component), đọc session từ cookie.
 * Không phải admin hoặc chưa đăng nhập thì trả false. Dùng để trả 404 cho /admin.
 */
export async function isPageAdmin(): Promise<boolean> {
  const jar = await cookies();
  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: { name: SUPABASE_AUTH_COOKIE, domain: AUTH_COOKIE_DOMAIN },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: () => {},
    },
  });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return false;

  const { data: profile } = await getSupabaseAdmin()
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .single();
  return profile?.role === 'admin' || isAdminEmail(data.user.email);
}
