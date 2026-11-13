import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { EmailOtpType } from '@supabase/supabase-js';
import { env } from '@/lib/env';
import { publicOrigin } from '@/lib/http/origin';

/**
 * Nhận link đăng nhập từ email. Hỗ trợ hai dạng:
 * - PKCE (mặc định của Supabase): /auth/confirm?code=...&next=/
 * - Token hash (template tùy chỉnh): /auth/confirm?token_hash=...&type=email&next=/
 */

const ALLOWED_TYPES: EmailOtpType[] = ['email', 'magiclink'];

function safeNextPath(raw: string | null): string {
  // Chỉ cho phép đường dẫn nội bộ, chặn chuyển hướng ra ngoài
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/';
  return raw;
}

/**
 * Phân loại lỗi để trang đăng nhập hiển thị đúng nguyên nhân:
 * - link_expired: link đã hết hạn hoặc đã được dùng
 * - other_browser: link được mở ở trình duyệt/thiết bị khác với lúc yêu cầu (PKCE thiếu verifier)
 * - invalid_link: các trường hợp còn lại
 */
function classifyAuthError(error: { code?: string; message: string }): string {
  const code = error.code ?? '';
  if (code === 'otp_expired' || code === 'flow_state_expired' || /expired/i.test(error.message)) {
    return 'link_expired';
  }
  if (code === 'flow_state_not_found' || code === 'bad_code_verifier' || /flow state/i.test(error.message)) {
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
  const loginUrl = (reason: string) => new URL(`/auth/login?error=${reason}`, origin);

  const hasCode = !!code;
  const hasTokenHash = !!tokenHash && !!type && ALLOWED_TYPES.includes(type);
  if (!hasCode && !hasTokenHash) {
    console.warn('[auth/confirm] thiếu code hoặc token_hash');
    return NextResponse.redirect(loginUrl('invalid_link'));
  }

  // Cookie session phải được gắn vào chính response redirect
  const response = NextResponse.redirect(new URL(next, origin));

  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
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
    const reason = classifyAuthError(error as { code?: string; message: string });
    console.error('[auth/confirm] lỗi xác thực:', reason, (error as { code?: string }).code, error.message);
    return NextResponse.redirect(loginUrl(reason));
  }

  // Xóa cookie "next" sau khi đăng nhập thành công
  response.cookies.set('sn_next', '', { path: '/', maxAge: 0 });
  return response;
}
