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

  // Mã đăng nhập lạc sang trang khác /auth/confirm: chỉ bỏ tham số code khỏi URL rồi chuyển về đúng đường dẫn đó.
  // Không đưa lại về /auth/confirm, nên không thể tạo vòng lặp chuyển hướng. Phiên đăng nhập được xử lý ở /auth/confirm.
  if (request.nextUrl.searchParams.has('code') && !pathname.startsWith('/auth/confirm')) {
    const clean = new URL(pathname, publicOrigin(request));
    request.nextUrl.searchParams.forEach((value, key) => {
      if (key !== 'code') clean.searchParams.append(key, value);
    });
    return NextResponse.redirect(clean);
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
