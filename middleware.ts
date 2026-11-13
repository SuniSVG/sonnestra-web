import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { publicOrigin } from '@/lib/http/origin';
import { SUPABASE_AUTH_COOKIE } from '@/lib/supabase/config';

/**
 * Chặn các trang cần đăng nhập ngay ở tầng máy chủ.
 * Chưa đăng nhập sẽ được chuyển tới /auth/login?next=<trang gốc>.
 * API vẫn được bảo vệ riêng bằng requireServerUser (trả 401).
 */
const PROTECTED_PREFIXES = [
  '/create',
  '/prompt',
  '/script',
  '/checkout',
  '/profile',
  '/settings',
  '/dashboard',
  '/jobs',
  '/image',
];

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Mã đăng nhập (PKCE) lạc sang trang khác /auth/confirm: chuyển đúng về /auth/confirm để đổi thành phiên.
  // Xảy ra khi Supabase không chấp nhận redirect URL và rơi về trang gốc hoặc trang khác.
  const loginCode = request.nextUrl.searchParams.get('code');
  if (loginCode && !pathname.startsWith('/auth/confirm')) {
    const confirmUrl = new URL('/auth/confirm', publicOrigin(request));
    confirmUrl.searchParams.set('code', loginCode);
    confirmUrl.searchParams.set('next', pathname === '/auth/login' ? '/' : pathname);
    return NextResponse.redirect(confirmUrl);
  }
  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  if (!isProtected) return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  // Thiếu cấu hình: không chặn ở đây, AuthGate phía client vẫn hiển thị yêu cầu đăng nhập
  if (!url || !key) return NextResponse.next();

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookieOptions: { name: SUPABASE_AUTH_COOKIE },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL('/auth/login', publicOrigin(request));
    loginUrl.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    // Chạy trên mọi trang để bắt mã đăng nhập lạc, trừ tài nguyên tĩnh
    '/((?!_next/static|_next/image|favicon.ico|\\.well-known/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|txt)$).*)',
    '/create/:path*',
    '/prompt/:path*',
    '/script/:path*',
    '/checkout/:path*',
    '/profile/:path*',
    '/settings/:path*',
    '/dashboard/:path*',
    '/jobs/:path*',
  ],
};
