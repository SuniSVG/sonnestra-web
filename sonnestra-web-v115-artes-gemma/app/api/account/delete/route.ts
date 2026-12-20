import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireServerUser, getSupabaseAdmin } from '@/lib/supabase/server';
import {
  ACCOUNT_CONFIRM,
  activeJobCount,
  jobIdsOf,
  queueOutputPurge,
  removeReferenceImages,
} from '@/lib/account/purge';

export const runtime = 'nodejs';

const bodySchema = z.object({ confirm: z.string() });

/**
 * Xóa tài khoản: hồ sơ, job, bố cục, khóa API và lịch sử token (ON DELETE CASCADE từ profiles), ảnh tham chiếu
 * và file đầu ra trên VPS. Đơn hàng và giao dịch thanh toán được giữ (orders.user_id đặt NULL, migration 034).
 * Số dư token còn lại bị mất cùng tài khoản và không được hoàn.
 */
export async function POST(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  const { user } = auth;

  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success || body.data.confirm.trim() !== ACCOUNT_CONFIRM) {
    return NextResponse.json(
      { error: { code: 'CONFIRM_REQUIRED', message: `Gõ đúng "${ACCOUNT_CONFIRM}" để xác nhận.` } },
      { status: 400 },
    );
  }

  const admin = getSupabaseAdmin();
  try {
    if ((await activeJobCount(admin, user.id)) > 0) {
      return NextResponse.json(
        { error: { code: 'JOBS_ACTIVE', message: 'Còn job đang chờ hoặc đang chạy. Hãy đợi chúng xong rồi thử lại.' } },
        { status: 409 },
      );
    }

    // Lấy danh sách job trước khi xóa (sau khi xóa tài khoản thì không còn để đọc)
    const jobIds = await jobIdsOf(admin, user.id);
    await removeReferenceImages(admin, user.id);

    // Xóa tài khoản trong Auth. Các bảng dữ liệu có ON DELETE CASCADE sẽ được dọn theo.
    const { error: authError } = await admin.auth.admin.deleteUser(user.id);
    if (authError) throw new Error(`Không xóa được tài khoản: ${authError.message}`);

    // Ghi yêu cầu xóa file đầu ra sau khi tài khoản đã xóa. Lỗi ở đây chỉ ghi log: tài khoản đã mất,
    // không còn cách thử lại qua giao diện, nên cần dọn tay theo log nếu xảy ra.
    try {
      await queueOutputPurge(admin, user.id, 'account', jobIds);
    } catch (e) {
      console.error('[account] không ghi được yêu cầu xóa file đầu ra', user.id, e);
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[account] delete lỗi', e);
    return NextResponse.json(
      { error: { code: 'DELETE_FAILED', message: 'Không xóa được tài khoản. Vui lòng thử lại sau.' } },
      { status: 500 },
    );
  }
}
