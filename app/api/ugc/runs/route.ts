import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireServerUser } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { getUgcVpsConfig } from '@/lib/ugc/vps';
import { startUgcRun, UgcDbError } from '@/lib/db/ugc';
import { UGC_RUN_START_FEE } from '@/config/pricing';

const bodySchema = z.object({ demo: z.boolean().optional() }).strict();

/**
 * Bắt đầu một lượt UGC: trừ phí mở lượt (100 token), hoặc tạo lượt demo miễn phí.
 * Video trong lượt được trừ riêng khi bắt đầu từng video (xem runs/[id]/videos).
 */
export async function POST(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  const userId = auth.user.id;

  const rate = checkRateLimit(`ugc-run:${userId}`, 10, 60_000);
  if (!rate.success) {
    return NextResponse.json({ error: { code: 'RATE_LIMITED', message: 'Bạn bắt đầu quá nhiều lượt. Thử lại sau ít phút.' } }, { status: 429 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Dữ liệu không hợp lệ' } }, { status: 400 });
  }
  const demo = parsed.data.demo === true;

  // Kiểm tra cấu hình trước khi trừ token: không để người dùng trả phí cho lượt không thể chạy
  if (!demo && getUgcVpsConfig() === null) {
    return NextResponse.json({ error: { code: 'VPS_NOT_CONFIGURED', message: 'Dịch vụ tạo video UGC đang bảo trì. Bạn có thể chạy thử demo.' } }, { status: 503 });
  }

  try {
    const { runId, newBalance } = await startUgcRun(userId, demo ? 0 : UGC_RUN_START_FEE);
    return NextResponse.json({ runId, demo, startFee: demo ? 0 : UGC_RUN_START_FEE, newBalance }, { status: 201 });
  } catch (err) {
    if (err instanceof UgcDbError && err.code === 'INSUFFICIENT_CREDITS') {
      return NextResponse.json(
        { error: { code: 'INSUFFICIENT_CREDITS', message: `Không đủ token. Mở lượt cần ${UGC_RUN_START_FEE} token.` } },
        { status: 402 }
      );
    }
    console.error('[ugc] startUgcRun failed', err);
    return NextResponse.json({ error: { code: 'UGC_RUN_FAILED', message: 'Không mở được lượt UGC. Thử lại sau.' } }, { status: 500 });
  }
}
