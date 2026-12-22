import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { publicOrigin } from '@/lib/http/origin';
import { AUTH_COOKIE_DOMAIN, SUPABASE_AUTH_COOKIE } from '@/lib/supabase/config';
import { AUTH_COOKIE_FLAGS, getUserWithoutRefresh, isDocumentNavigation } from '@/lib/supabase/session';
import { LOCALE_COOKIE, LOCALE_HEADER, LOCALE_PREFIX, localeFromPathPrefix, type Locale } from '@/lib/i18n/config';
import { API_V1_CORS_HEADERS, isApiV1Path } from '@/lib/api-v1/cors';
import { isPlatformHost } from '@/lib/platform/host';
import { isChatHost } from '@/lib/chat/host';

/**
 * Chặn các trang cần đăng nhập ngay ở tầng máy chủ.
 * Chưa đăng nhập sẽ được chuyển tới /auth/login?next=<trang gốc>.
 * API vẫn được bảo vệ riêng bằng requireServerUser (trả 401).
 */
const PROTECTED_PREFIXES = [
  '/create',
  '/script',
  '/minimal-ads',
  '/translate',
  '/checkout',
  '/profile',
  '/settings',
  '/dashboard',
  '/jobs',
  '/image',
  '/chat/app',
];

/** Trang miễn phí mở cho khách. Nằm trong nhóm /create nên phải được loại trừ rõ ràng. */
const FREE_PUBLIC_PREFIXES = ['/create/free'];

/**
 * Ngôn ngữ nằm trong đường dẫn:
 *  - Không tiền tố (/pricing): tiếng Việt, là bản chuẩn.
 *  - /en/pricing: tiếng Anh. /zh/pricing: tiếng Trung giản thể. Hai bản này được viết lại (rewrite) về cùng trang, nên không cần thư mục riêng.
 *  - /vi/pricing: chuyển 301 về /pricing để không có hai URL cho cùng một nội dung.
 * Lý do: trước đây ngôn ngữ theo IP, nên trình thu thập dữ liệu ở Mỹ chỉ thấy bản tiếng Anh.
 */

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export async function middleware(request: NextRequest) {
  const { search } = request.nextUrl;
  const rawPath = request.nextUrl.pathname;

  // API riêng (/api/v1): chỉ xác thực bằng API key, không dính ngôn ngữ, cookie hay chuyển hướng đăng nhập.
  // Trả lời preflight OPTIONS và gắn CORS để app web khác gọi được từ trình duyệt.
  if (isApiV1Path(rawPath)) {
    if (request.method === 'OPTIONS') return new NextResponse(null, { status: 204, headers: API_V1_CORS_HEADERS });
    const res = NextResponse.next();
    for (const [k, v] of Object.entries(API_V1_CORS_HEADERS)) res.headers.set(k, v);
    return res;
  }
  // Tên miền platform.sonnestra.io.vn: trang gốc hiển thị trang Platform (app/platform).
  // Các đường dẫn khác vẫn chạy bình thường trên cùng một site.
  if (rawPath === '/' && isPlatformHost(request.headers)) {
    const target = request.nextUrl.clone();
    target.pathname = '/platform';
    const response = NextResponse.rewrite(target);
    response.headers.append('Vary', 'Host');
    return response;
  }

  // Tên miền chat.sonnestra.io.vn: trang gốc hiển thị trang giới thiệu (app/chat-landing) có khung chat mô phỏng.
  // Nút "Mở Artes Chat" dẫn tới /chat/app, trang này tự kiểm tra đăng nhập và chuyển tới trang đăng nhập nếu cần.
  if (rawPath === '/' && isChatHost(request.headers)) {
    const target = request.nextUrl.clone();
    target.pathname = '/chat-landing';
    const response = NextResponse.rewrite(target);
    response.headers.append('Vary', 'Host');
    return response;
  }

  const prefix = localeFromPathPrefix(rawPath);
  const bare = prefix ? rawPath.slice(prefix.length + 1) || '/' : rawPath;
  const origin = publicOrigin(request);

  if (prefix === 'vi') {
    return NextResponse.redirect(new URL(`${bare}${search}`, origin), 301);
  }

  // Người đã chọn tiếng Anh hoặc tiếng Trung mà vào đường dẫn không tiền tố (ví dụ từ liên kết nội bộ) thì chuyển sang đúng tiền tố.
  // Chỉ áp dụng cho yêu cầu mở trang HTML, không áp dụng cho API hay tài nguyên. Trình thu thập không có cookie nên không bị ảnh hưởng.
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  const wantsPage = request.headers.get('accept')?.includes('text/html') ?? false;
  // Trang Hồng Quả dùng chung một HTML cho mọi người (CDN cache), nên không phụ thuộc cookie ngôn ngữ.
  const isHongguo = bare === '/hongguo' || bare.startsWith('/hongguo/') || bare === '/api/hongguo';
  if (!prefix && !isHongguo && (cookieLocale === 'en' || cookieLocale === 'zh') && wantsPage && !bare.startsWith('/api/')) {
    const cookiePrefix = LOCALE_PREFIX[cookieLocale];
    const redirect = NextResponse.redirect(new URL(`${bare === '/' ? cookiePrefix : `${cookiePrefix}${bare}`}${search}`, origin), 302);
    redirect.headers.append('Vary', 'Cookie');
    return redirect;
  }

  const locale: Locale = prefix ?? 'vi';
  const isPrefixed = locale !== 'vi';
  const publicPath = isPrefixed ? (bare === '/' ? LOCALE_PREFIX[locale] : `${LOCALE_PREFIX[locale]}${bare}`) : bare;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER, locale);

  const passThrough = () => {
    let response: NextResponse;
    if (isPrefixed) {
      const target = request.nextUrl.clone();
      target.pathname = bare;
      response = NextResponse.rewrite(target, { request: { headers: requestHeaders } });
      // Chỉ ghi cookie khi giá trị thay đổi, để phần lớn yêu cầu không có Set-Cookie (CDN không cache được khi có)
      if (cookieLocale !== locale) {
        response.cookies.set(LOCALE_COOKIE, locale, {
          path: '/',
          maxAge: LOCALE_COOKIE_MAX_AGE,
          sameSite: 'lax',
          secure: origin.startsWith('https:'),
        });
      }
    } else {
      response = NextResponse.next({ request: { headers: requestHeaders } });
    }
    // Cùng một URL nhưng khác nội dung theo cookie ngôn ngữ thì không được dùng chung cache.
    // Riêng /hongguo, nội dung chỉ phụ thuộc URL nên bỏ Vary để CDN cache được cho mọi người.
    if (!isHongguo) response.headers.append('Vary', 'Cookie');
    return response;
  };

  // Mã đăng nhập lạc sang trang khác /auth/confirm: chỉ bỏ tham số code khỏi URL rồi chuyển về đúng đường dẫn đó.
  if (request.nextUrl.searchParams.has('code') && !bare.startsWith('/auth/confirm')) {
    const clean = new URL(publicPath, origin);
    request.nextUrl.searchParams.forEach((value, key) => {
      if (key !== 'code') clean.searchParams.append(key, value);
    });
    return NextResponse.redirect(clean);
  }

  const isProtected = PROTECTED_PREFIXES.some((p) => bare === p || bare.startsWith(`${p}/`));
  // Các bản miễn phí (/create/free, /create/free/image) mở cho cả khách, không cần đăng nhập
  const isFreePublic = FREE_PUBLIC_PREFIXES.some((p) => bare === p || bare.startsWith(`${p}/`));
  if (!isProtected || isFreePublic) return passThrough();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  // Thiếu cấu hình: không chặn ở đây, AuthGate phía client vẫn hiển thị yêu cầu đăng nhập
  if (!url || !key) return passThrough();

  // Trang cần đăng nhập không được CDN hay trình duyệt lưu đệm, tránh lộ dữ liệu cá nhân.
  const privatePassThrough = () => {
    const res = passThrough();
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  };

  // Điều hướng trang thật: đây là nơi DUY NHẤT phía máy chủ được làm mới token,
  // và phải ghi cookie mới trở lại để refresh token cũ không bị dùng lại.
  // Tên miền phụ (chat, platform) chỉ đọc phiên, không làm mới. Tên miền chính làm mới như bình thường.
  const secondaryHost = isChatHost(request.headers) || isPlatformHost(request.headers);
  if (isDocumentNavigation(request.headers) && secondaryHost) {
    const readUser = await getUserWithoutRefresh(request.cookies.getAll());
    if (!readUser) {
      const loginUrl = new URL('/auth/login', origin);
      loginUrl.searchParams.set('next', `${publicPath}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    return privatePassThrough();
  }

  if (isDocumentNavigation(request.headers)) {
    let supabaseResponse = privatePassThrough();
    const supabase = createServerClient(url, key, {
      cookieOptions: { name: SUPABASE_AUTH_COOKIE, domain: AUTH_COOKIE_DOMAIN, ...AUTH_COOKIE_FLAGS },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = privatePassThrough();
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, { ...options, ...AUTH_COOKIE_FLAGS })
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      const loginUrl = new URL('/auth/login', origin);
      loginUrl.searchParams.set('next', `${publicPath}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    return supabaseResponse;
  }

  // Yêu cầu nền (RSC, prefetch, fetch của Next.js): KHÔNG làm mới token ở đây.
  // Không có cookie phiên thì trả 401 để trình duyệt tải lại trang đầy đủ và chuyển sang đăng nhập.
  // Có cookie nhưng access token đã hết hạn thì cho qua: trình duyệt tự làm mới, còn dữ liệu nhạy cảm
  // luôn được API kiểm tra lại bằng requireServerUser.
  const hasSessionCookie = request.cookies
    .getAll()
    .some((c) => c.name === SUPABASE_AUTH_COOKIE || c.name.startsWith(`${SUPABASE_AUTH_COOKIE}.`));
  if (!hasSessionCookie) {
    return new NextResponse(null, { status: 401, headers: { 'Cache-Control': 'private, no-store' } });
  }
  return privatePassThrough();
}

export const config = {
  matcher: [
    // Chạy trên mọi trang để bắt mã đăng nhập lạc và xác định ngôn ngữ, trừ tài nguyên tĩnh
    '/((?!_next/static|_next/image|favicon.ico|\\.well-known/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|txt)$).*)',
    '/create/:path*',
      '/script/:path*',
    '/minimal-ads/:path*',
    '/checkout/:path*',
    '/profile/:path*',
    '/settings/:path*',
    '/dashboard/:path*',
    '/jobs/:path*',
    '/chat/app/:path*',
  ],
};
