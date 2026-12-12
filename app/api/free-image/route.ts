import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { FREE_IMAGE } from '@/config/free-image';
import { claimFreeImageSlot, getFreeImageUsedToday, toImageQuota } from '@/lib/db/free-image';
import { getGuestUsedToday, claimGuestSlot } from '@/lib/db/free-anon';
import { resolveFreeActor, withDeviceCookie, type FreeActor } from '@/lib/free-anon/actor';

/** Số lượt còn lại theo người dùng: tài khoản có hạn mức riêng, khách có hạn mức theo thiết bị. */
function quotaBody(actor: FreeActor, used: number) {
  const limit = actor.mode === 'user' ? FREE_IMAGE.userDailyLimit : FREE_IMAGE.guestDailyLimit;
  return { ...toImageQuota(used, limit), mode: actor.mode };
}

/** Trả về số lượt ảnh đã dùng và còn lại trong ngày. Không cần đăng nhập. */
export async function GET(req: NextRequest) {
  try {
    const actor = await resolveFreeActor(req);
    const used = actor.mode === 'user' ? await getFreeImageUsedToday(actor.userId) : await getGuestUsedToday('image', actor.deviceKey);
    return withDeviceCookie(NextResponse.json({ success: true, quota: quotaBody(actor, used) }), actor);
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
    const actor = await resolveFreeActor(req);

    const rate = checkRateLimit(`free-image:${actor.rateKey}`, 3, 60 * 1000);
    if (!rate.success) {
      return NextResponse.json(
        { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Bạn thao tác quá nhanh. Vui lòng đợi một chút rồi thử lại.' } },
        { status: 429 }
      );
    }

    if (actor.mode === 'user') {
      const result = await claimFreeImageSlot(actor.userId);
      if (result.status === 'user_limit') {
        return NextResponse.json(
          {
            error: {
              code: 'FREE_DAILY_LIMIT',
              message: `Bạn đã dùng hết ${FREE_IMAGE.userDailyLimit} lượt tạo ảnh miễn phí hôm nay. Lượt mới được cấp vào 00:00 giờ Việt Nam.`,
            },
            quota: quotaBody(actor, result.used),
          },
          { status: 429 }
        );
      }
      return NextResponse.json({ success: true, quota: quotaBody(actor, result.used) });
    }

    const result = await claimGuestSlot('image', actor.deviceKey, actor.ipKey, FREE_IMAGE.guestDailyLimit, FREE_IMAGE.guestIpDailyLimit);
    if (result.status !== 'ok') {
      const message =
        result.status === 'device_limit'
          ? `Bạn đã dùng hết ${FREE_IMAGE.guestDailyLimit} lượt miễn phí hôm nay. Đăng nhập để có thêm lượt, hoặc quay lại vào ngày mai.`
          : 'Mạng này đã dùng hết lượt miễn phí hôm nay. Đăng nhập để có thêm lượt, hoặc thử lại vào ngày mai.';
      return NextResponse.json(
        { error: { code: 'FREE_DAILY_LIMIT', message }, quota: quotaBody(actor, result.used) },
        { status: 429 }
      );
    }
    return withDeviceCookie(NextResponse.json({ success: true, quota: quotaBody(actor, result.used) }), actor);
  } catch (error: unknown) {
    console.error('[api/free-image POST]', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: { code: 'CLAIM_FAILED', message: 'Không thể xác nhận lượt miễn phí. Vui lòng thử lại.' } },
      { status: 500 }
    );
  }
}
