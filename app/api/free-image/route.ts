import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { FREE_IMAGE } from '@/config/free-image';
import { claimFreeImageSlot, getFreeImageUsedToday, toImageQuota } from '@/lib/db/free-image';

/** Yêu cầu đăng nhập và email đã được xác nhận (chống tạo nhiều tài khoản ảo) */
async function requireConfirmedUser(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth;
  if (!auth.user.emailConfirmed) {
    return {
      response: NextResponse.json(
        {
          error: {
            code: 'EMAIL_NOT_CONFIRMED',
            message: 'Vui lòng xác nhận email của bạn trước khi dùng bản miễn phí.',
          },
        },
        { status: 403 }
      ),
    };
  }
  return auth;
}

/** Trả về số lượt ảnh đã dùng và còn lại trong ngày */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireConfirmedUser(req);
    if ('response' in auth) return auth.response;

    const used = await getFreeImageUsedToday(auth.user.id);
    return NextResponse.json({ success: true, quota: toImageQuota(used) });
  } catch (error: unknown) {
    console.error('[api/free-image GET]', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: { code: 'QUOTA_FAILED', message: 'Không tải được số lượt còn lại.' } },
      { status: 500 }
    );
  }
}

/** Ghi nhận một lượt dùng trước khi trình duyệt gọi Space. Trả 429 nếu hết lượt. */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireConfirmedUser(req);
    if ('response' in auth) return auth.response;
    const { user } = auth;

    const rate = checkRateLimit(`free-image:${user.id}`, 3, 60 * 1000);
    if (!rate.success) {
      return NextResponse.json(
        { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Bạn thao tác quá nhanh. Vui lòng đợi một chút rồi thử lại.' } },
        { status: 429 }
      );
    }

    const result = await claimFreeImageSlot(user.id);

    if (result.status === 'user_limit') {
      return NextResponse.json(
        {
          error: {
            code: 'FREE_DAILY_LIMIT',
            message: `Bạn đã dùng hết ${FREE_IMAGE.userDailyLimit} lượt tạo ảnh miễn phí hôm nay. Lượt mới được cấp vào 00:00 giờ Việt Nam.`,
          },
          quota: toImageQuota(result.used),
        },
        { status: 429 }
      );
    }

    return NextResponse.json({ success: true, quota: toImageQuota(result.used) });
  } catch (error: unknown) {
    console.error('[api/free-image POST]', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: { code: 'CLAIM_FAILED', message: 'Không thể xác nhận lượt miễn phí. Vui lòng thử lại.' } },
      { status: 500 }
    );
  }
}
