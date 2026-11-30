import { NextResponse, type NextRequest } from 'next/server';
import { publicOrigin } from '@/lib/http/origin';
import { hasAuthCookie } from '@/lib/auth/cookies';
import { LOCALE_COOKIE, LOCALE_HEADER } from '@/lib/i18n/config';
import { API_V1_CORS_HEADERS, isApiV1Path } from '@/lib/api-v1/cors';
import { buildSiteCsp, generateNonce } from '@/lib/security/csp';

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

/**
 * Ngôn ngữ nằm trong đường dẫn:
 *  - Không tiền tố (/pricing): tiếng Việt, là bản chuẩn.
 *  - /en/pricing: tiếng Anh. Bản này được viết lại (rewrite) về cùng trang, nên không cần thư mục riêng.
 *  - /vi/pricing: chuyển 301 về /pricing để không có hai URL cho cùng một nội dung.
 * Lý do: trước đây ngôn ngữ theo IP, nên trình thu thập dữ liệu ở Mỹ chỉ thấy bản tiếng Anh.
 */
const LOCALE_PREFIX_RE = /^\/(en|vi)(?=\/|$)/;

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const SCANNER_PATH_RE =
  /(^|\/)(\.env|\.git|\.svn|wp-admin|wp-login\.php|wp-content|wp-includes|xmlrpc\.php|phpmyadmin)(\/|$)|\.(php|asp|aspx|jsp|cgi)$/i;

/** Khu quản trị: giao diện (/admin) và API (/api/admin). */
const ADMIN_PATH_RE = /^\/(?:api\/)?admin(?=\/|$)/;

export async function middleware(request: NextRequest) {
  const { search } = request.nextUrl;
  const rawPath = request.nextUrl.pathname;

  // Chặn sớm các đường dẫn dò quét (WordPress, file .env/.git, script PHP...) để không tốn lượt render hay function.
  if (SCANNER_PATH_RE.test(rawPath)) {
    return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  }

  // API riêng (/api/v1): chỉ xác thực bằng API key, không dính ngôn ngữ, cookie hay chuyển hướng đăng nhập.
  // Trả lời preflight OPTIONS và gắn CORS để app web khác gọi được từ trình duyệt.
  if (isApiV1Path(rawPath)) {
    if (request.method === 'OPTIONS') return new NextResponse(null, { status: 204, headers: API_V1_CORS_HEADERS });
    const res = NextResponse.next();
    for (const [k, v] of Object.entries(API_V1_CORS_HEADERS)) res.headers.set(k, v);
    return res;
  }
  const prefix = rawPath.match(LOCALE_PREFIX_RE)?.[1] as 'en' | 'vi' | undefined;
  const bare = prefix ? rawPath.slice(prefix.length + 1) || '/' : rawPath;
  const origin = publicOrigin(request);

  if (prefix === 'vi') {
    return NextResponse.redirect(new URL(`${bare}${search}`, origin), 301);
  }

  // Người đã chọn tiếng Anh mà vào đường dẫn không tiền tố (ví dụ từ liên kết nội bộ) thì chuyển sang /en.
  // Chỉ áp dụng cho yêu cầu mở trang HTML, không áp dụng cho API hay tài nguyên. Trình thu thập không có cookie nên không bị ảnh hưởng.
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  const wantsPage = request.headers.get('accept')?.includes('text/html') ?? false;
  if (!prefix && cookieLocale === 'en' && wantsPage && !bare.startsWith('/api/')) {
    const redirect = NextResponse.redirect(new URL(`${bare === '/' ? '/en' : `/en${bare}`}${search}`, origin), 302);
    redirect.headers.append('Vary', 'Cookie');
    return redirect;
  }

  const isEn = prefix === 'en';
  const locale = isEn ? 'en' : 'vi';
  const publicPath = isEn ? (bare === '/' ? '/en' : `/en${bare}`) : bare;

  // CSP theo từng yêu cầu: nonce mới mỗi lần, nên script inline không có nonce (XSS) sẽ không chạy được.
  // Next.js tự đọc nonce từ header CSP của request và gắn vào script của framework.
  // Dev giữ 'unsafe-inline' vì HMR cần.
  const nonce = process.env.NODE_ENV === 'production' ? generateNonce() : undefined;
  const csp = buildSiteCsp(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER, locale);
  requestHeaders.set('Content-Security-Policy', csp);
  if (nonce) requestHeaders.set('x-nonce', nonce);

  // Khu quản trị không lộ ra với người chưa có phiên: không cookie đăng nhập và không Bearer token thì trả 404
  // như một đường dẫn không tồn tại (không 401/403 để máy quét không "phát hiện" được trang admin).
  // Quyền thật vẫn do requireServerAdmin và AdminLayout kiểm tra; đây chỉ là lớp ngoài cùng.
  if (
    ADMIN_PATH_RE.test(bare) &&
    !request.headers.has('authorization') &&
    !hasAuthCookie(request.cookies.getAll().map((c) => c.name))
  ) {
    const notFound = NextResponse.rewrite(new URL('/__not-found', origin), {
      status: 404,
      request: { headers: requestHeaders },
    });
    notFound.headers.set('Content-Security-Policy', csp);
    notFound.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return notFound;
  }

  const passThrough = () => {
    let response: NextResponse;
    if (isEn) {
      const target = request.nextUrl.clone();
      target.pathname = bare;
      response = NextResponse.rewrite(target, { request: { headers: requestHeaders } });
      response.cookies.set(LOCALE_COOKIE, 'en', {
        path: '/',
        maxAge: LOCALE_COOKIE_MAX_AGE,
        sameSite: 'lax',
        secure: origin.startsWith('https:'),
      });
    } else {
      response = NextResponse.next({ request: { headers: requestHeaders } });
    }
    // Cùng một URL nhưng khác nội dung theo cookie ngôn ngữ thì không được dùng chung cache
    response.headers.append('Vary', 'Cookie');
    response.headers.set('Content-Security-Policy', csp);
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
  if (!isProtected) return passThrough();

  // Chỉ kiểm tra có cookie phiên hay không, KHÔNG gọi Supabase ở đây.
  // Trước đây mỗi lần chuyển trang vào khu vực riêng tư phải chờ một lượt getUser() qua mạng (0.3–1s).
  // Trang vẫn được bảo vệ: API kiểm tra lại bằng requireServerUser, còn AuthGate kiểm tra phiên trong trình duyệt.
  if (!hasAuthCookie(request.cookies.getAll().map((c) => c.name))) {
    const loginUrl = new URL('/auth/login', origin);
    loginUrl.searchParams.set('next', `${publicPath}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return passThrough();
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
