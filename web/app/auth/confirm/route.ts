import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { EmailOtpType } from '@supabase/supabase-js';
import { env } from '@/lib/env';
import { publicOrigin } from '@/lib/http/origin';
import { AUTH_COOKIE_DOMAIN, SUPABASE_AUTH_COOKIE } from '@/lib/supabase/config';

/**
 * Nhận link đăng nhập từ email. Hỗ trợ hai dạng:
 * - PKCE (mặc định của Supabase): /auth/confirm?code=...&next=/
 * - Token hash (template tùy chỉnh): /auth/confirm?token_hash=...&type=email&next=/
 */

const ALLOWED_TYPES: EmailOtpType[] = ['email', 'magiclink'];

function safeNextPath(raw: string | null): string {
  // Chỉ cho phép đường dẫn nội bộ, bỏ query/hash để next không bao giờ mang theo code,
  // và không quay lại trang xác nhận hoặc đăng nhập (tránh vòng lặp chuyển hướng).
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return '/';
  const path = raw.split(/[?#]/)[0] || '/';
  if (path.startsWith('/auth/confirm') || path.startsWith('/auth/login')) return '/';
  return path;
}

/**
 * Phân loại lỗi để trang đăng nhập hiển thị đúng nguyên nhân:
 * - link_expired: link đã hết hạn hoặc đã được dùng
 * - other_browser: link được mở ở trình duyệt khác với lúc yêu cầu (PKCE thiếu verifier)
 * - invalid_link: các trường hợp còn lại
 */
function classifyAuthError(error: { code?: string; message: string }): string {
  const code = error.code ?? '';
  if (code === 'otp_expired' || code === 'flow_state_expired' || /expired/i.test(error.message)) {
    return 'link_expired';
  }
  // pkce_code_verifier_not_found: link được mở ở trình duyệt khác với lúc yêu cầu (cookie PKCE không có)
  if (
    code === 'pkce_code_verifier_not_found' ||
    code === 'flow_state_not_found' ||
    code === 'bad_code_verifier' ||
    /code verifier|flow state/i.test(error.message)
  ) {
    return 'other_browser';
  }
  return 'invalid_link';
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const cookieNext = req.cookies.get('sn_next')?.value;
  let decodedCookieNext: string | null = null;
  if (cookieNext) {
    try {
      decodedCookieNext = decodeURIComponent(cookieNext);
    } catch {
      decodedCookieNext = null;
    }
  }
  const next = safeNextPath(searchParams.get('next') ?? decodedCookieNext);

  const origin = publicOrigin(req);
  const loginUrl = (reason: string, detail?: string) => {
    const url = new URL(`/auth/login?error=${reason}`, origin);
    if (detail) url.searchParams.set('detail', detail.slice(0, 80));
    return url;
  };

  const hasCode = !!code;
  const hasTokenHash = !!tokenHash && !!type && ALLOWED_TYPES.includes(type);
  if (!hasCode && !hasTokenHash) {
    console.warn('[auth/confirm] thiếu code hoặc token_hash');
    return NextResponse.redirect(loginUrl('invalid_link'));
  }

  // Cookie session phải được gắn vào chính response redirect
  const response = NextResponse.redirect(new URL(next, origin));

  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: { name: SUPABASE_AUTH_COOKIE, domain: AUTH_COOKIE_DOMAIN },
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) => {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { error } = hasCode
    ? await supabase.auth.exchangeCodeForSession(code!)
    : await supabase.auth.verifyOtp({ token_hash: tokenHash!, type: type! });

  if (error) {
    // Đã có phiên hợp lệ sẵn (link mở lần hai, hoặc trình quét email đã dùng link trước): coi như thành công
    const { data: current } = await supabase.auth.getUser();
    if (current.user) return response;

    const errCode = (error as { code?: string }).code ?? 'unknown';
    const reason = classifyAuthError(error as { code?: string; message: string });
    console.error('[auth/confirm] lỗi xác thực:', reason, errCode, error.message);
    return NextResponse.redirect(loginUrl(reason, errCode));
  }

  // Xóa cookie "next" sau khi đăng nhập thành công
  response.cookies.set('sn_next', '', { path: '/', maxAge: 0 });
  return response;
}
