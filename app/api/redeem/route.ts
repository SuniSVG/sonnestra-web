import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { redeemCodeSchema } from '@/lib/validations/api';
import { redeemCode, getRedeemOverview } from '@/lib/db/redeem';
import { redeemHttpStatus, redeemMessage } from '@/lib/redeem/format';
import { clientIp } from '@/lib/http/client-ip';

/** Yêu cầu đăng nhập và email đã xác nhận (chống tạo tài khoản ảo hàng loạt để gom mã). */
async function requireConfirmedUser(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth;
  if (!auth.user.emailConfirmed) {
    return {
      response: NextResponse.json(
        { error: { code: 'EMAIL_NOT_CONFIRMED', message: 'Vui lòng xác nhận email của bạn trước khi nhập mã.' } },
        { status: 403 }
      ),
    };
  }
  return auth;
}

/**
 * Nhập mã nhận token.
 * Lớp 1 (nhanh, theo instance): 10 lần/phút/tài khoản.
 * Lớp 2 (chính, trong DB, đúng trên mọi instance): khóa khi nhập sai nhiều, giới hạn theo IP,
 * theo giờ, theo ngày, trọn đời. Xem migration 026.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireConfirmedUser(req);
    if ('response' in auth) return auth.response;
    const { user } = auth;

    const rate = checkRateLimit(`redeem:${user.id}`, 10, 60 * 1000);
    if (!rate.success) {
      const wait = Math.ceil(rate.resetInMs / 1000);
      return NextResponse.json(
        { error: { code: 'RATE_LIMIT_EXCEEDED', message: `Bạn thao tác quá nhanh. Vui lòng đợi ${wait} giây.` } },
        { status: 429, headers: { 'Retry-After': String(wait) } }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = redeemCodeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_CODE_FORMAT',
            message: parsed.error.issues[0]?.message ?? 'Mã không hợp lệ. Vui lòng kiểm tra lại.',
          },
        },
        { status: 400 }
      );
    }

    const result = await redeemCode(user.id, parsed.data.code, clientIp(req.headers));

    if (result.status === 'ok') {
      return NextResponse.json(
        {
          success: true,
          tokens: result.tokens,
          newBalance: result.new_balance,
          expiresAt: result.expires_at ?? null,
          message: redeemMessage(result),
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
    if (result.retry_after_seconds) headers['Retry-After'] = String(result.retry_after_seconds);
    return NextResponse.json(
      {
        // `result` để giao diện tự dựng thông báo đúng ngôn ngữ; `message` là bản tiếng Việt cho client khác
        error: { code: `REDEEM_${result.status.toUpperCase()}`, message: redeemMessage(result) },
        result,
      },
      { status: redeemHttpStatus(result.status), headers }
    );
  } catch (error: unknown) {
    console.error('[api/redeem POST]', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: { code: 'REDEEM_FAILED', message: 'Không nhập được mã. Vui lòng thử lại sau.' } },
      { status: 500 }
    );
  }
}

/** Trạng thái cho ô nhập mã: đã từng mua chưa và các mã đã nhận gần đây. */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireServerUser(req);
    if ('response' in auth) return auth.response;
    const overview = await getRedeemOverview(auth.user.id);
    return NextResponse.json({ success: true, ...overview }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error: unknown) {
    console.error('[api/redeem GET]', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: { code: 'REDEEM_OVERVIEW_FAILED', message: 'Không tải được thông tin mã quà tặng.' } },
      { status: 500 }
    );
  }
}
