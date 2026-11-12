import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { FREE_VIDEO } from '@/config/free-video';
import { claimFreeVideoSlot, getFreeVideoUsedToday, toQuota } from '@/lib/db/free-video';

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

/** Trả về số lượt đã dùng và còn lại trong ngày */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireConfirmedUser(req);
    if ('response' in auth) return auth.response;

    const used = await getFreeVideoUsedToday(auth.user.id);
    return NextResponse.json({ success: true, quota: toQuota(used) });
  } catch (error: unknown) {
    console.error('[api/free-video GET]', error instanceof Error ? error.message : error);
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

    const rate = checkRateLimit(`free-video:${user.id}`, 3, 60 * 1000);
    if (!rate.success) {
      return NextResponse.json(
        { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Bạn thao tác quá nhanh. Vui lòng đợi một chút rồi thử lại.' } },
        { status: 429 }
      );
    }

    const result = await claimFreeVideoSlot(user.id);

    if (result.status === 'user_limit') {
      return NextResponse.json(
        {
          error: {
            code: 'FREE_DAILY_LIMIT',
            message: `Bạn đã dùng hết ${FREE_VIDEO.userDailyLimit} lượt miễn phí hôm nay. Lượt mới được cấp vào 00:00 giờ Việt Nam.`,
          },
          quota: toQuota(result.used),
        },
        { status: 429 }
      );
    }


    return NextResponse.json({ success: true, quota: toQuota(result.used) });
  } catch (error: unknown) {
    console.error('[api/free-video POST]', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: { code: 'CLAIM_FAILED', message: 'Không thể xác nhận lượt miễn phí. Vui lòng thử lại.' } },
      { status: 500 }
    );
  }
}
