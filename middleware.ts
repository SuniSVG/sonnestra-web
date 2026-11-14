import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { publicOrigin } from '@/lib/http/origin';
import { SUPABASE_AUTH_COOKIE } from '@/lib/supabase/config';
import { LOCALE_COOKIE, LOCALE_HEADER, resolveLocale } from '@/lib/i18n/config';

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

/** Quốc gia của người truy cập: header từ nhà cung cấp hosting hoặc CDN. */
function countryOf(request: NextRequest): string | undefined {
  return (
    request.headers.get('x-country') ??
    request.headers.get('x-vercel-ip-country') ??
    request.headers.get('cf-ipcountry') ??
    undefined
  );
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Ngôn ngữ: cookie người dùng chọn > IP Việt Nam (vi) > nơi khác (en)
  const locale = resolveLocale(request.cookies.get(LOCALE_COOKIE)?.value, countryOf(request));
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER, locale);
  const passThrough = () => {
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    // Cùng một URL nhưng khác ngôn ngữ thì không được dùng chung cache
    response.headers.append('Vary', 'Cookie, X-Country');
    return response;
  };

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
  if (!isProtected) return passThrough();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  // Thiếu cấu hình: không chặn ở đây, AuthGate phía client vẫn hiển thị yêu cầu đăng nhập
  if (!url || !key) return passThrough();

  let supabaseResponse = passThrough();

  const supabase = createServerClient(url, key, {
    cookieOptions: { name: SUPABASE_AUTH_COOKIE },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = passThrough();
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
    // Chạy trên mọi trang để bắt mã đăng nhập lạc và xác định ngôn ngữ, trừ tài nguyên tĩnh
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
