import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireServerUser, getSupabaseAdmin } from '@/lib/supabase/server';
import {
  WIPE_CONFIRM,
  activeJobCount,
  jobIdsOf,
  queueOutputPurge,
  removeReferenceImages,
} from '@/lib/account/purge';

export const runtime = 'nodejs';

const bodySchema = z.object({ confirm: z.string() });

/**
 * Xóa toàn bộ dữ liệu làm việc (job, file đầu ra, ảnh tham chiếu, bố cục, khóa API) nhưng giữ tài khoản,
 * hồ sơ và số dư token. Lịch sử giao dịch token được giữ để đối soát.
 */
export async function POST(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  const { user } = auth;

  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success || body.data.confirm.trim() !== WIPE_CONFIRM) {
    return NextResponse.json(
      { error: { code: 'CONFIRM_REQUIRED', message: `Gõ đúng "${WIPE_CONFIRM}" để xác nhận.` } },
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

    const jobIds = await jobIdsOf(admin, user.id);
    // Ghi yêu cầu trước để worker xóa file đầu ra theo danh sách job đã lấy
    await queueOutputPurge(admin, user.id, 'wipe', jobIds);
    const removedReferences = await removeReferenceImages(admin, user.id);

    for (const table of ['jobs', 'user_layouts', 'api_keys', 'translation_jobs']) {
      const { error } = await admin.from(table).delete().eq('user_id', user.id);
      if (error) throw new Error(`Không xóa được ${table}: ${error.message}`);
    }

    return NextResponse.json({ ok: true, removedJobs: jobIds.length, removedReferenceImages: removedReferences });
  } catch (e) {
    console.error('[account] wipe-data lỗi', e);
    return NextResponse.json(
      { error: { code: 'WIPE_FAILED', message: 'Không xóa được dữ liệu. Vui lòng thử lại sau.' } },
      { status: 500 },
    );
  }
}
