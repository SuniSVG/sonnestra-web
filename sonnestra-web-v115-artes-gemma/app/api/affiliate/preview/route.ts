import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireServerUser } from '@/lib/supabase/server';
import { planCommaSplit, estimateCost } from '@/lib/affiliate/plan';
import { FM_MAX_SCRIPT_CHARS, FM_MAX_SEC, FM_MIN_SEC, FM_STEP_SEC } from '@/config/affiliate';

/** Xem trước Affiliate Ads: chia đoạn và ước lượng giá. Không trừ token. */
const BodySchema = z.object({
  script: z.string().trim().min(10, 'Kịch bản quá ngắn').max(FM_MAX_SCRIPT_CHARS),
  durationSec: z
    .number()
    .int()
    .min(FM_MIN_SEC)
    .max(FM_MAX_SEC)
    .refine((n) => n % FM_STEP_SEC === 0, 'Thời lượng phải là bội của 5 giây'),
  mode: z.enum(['vieneu', 'pika']),
  split: z.enum(['voice', 'comma']),
  aspect: z.enum(['9:16', '16:9', '1:1']),
});

export async function POST(req: NextRequest) {
  try {
    const authResult = await requireServerUser(req);
    if ('response' in authResult) return authResult.response;

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ' } },
        { status: 400 },
      );
    }
    const { script, durationSec, mode, split } = parsed.data;

    // Mode Pika luôn chia theo dấu phẩy. Chia theo giọng đọc cần VieNeu nên xem trước chỉ là ước lượng.
    const plan = planCommaSplit(script, durationSec);
    const precise = mode === 'vieneu' && split === 'voice' ? false : true;
    const warnings = [...plan.warnings];
    if (!precise) {
      warnings.push('Đang xem trước theo ước lượng. Giá và độ dài chính xác sẽ tính theo giọng đọc khi tạo video.');
    }

    return NextResponse.json({
      success: true,
      ok: plan.ok,
      precise,
      seconds: plan.seconds,
      estimatedCost: plan.ok ? estimateCost(plan.seconds) : 0,
      segments: plan.segments.map((s) => ({ text: s.text, seconds: s.seconds })),
      warnings,
    });
  } catch (error) {
    console.error('[affiliate/preview] lỗi:', error);
    return NextResponse.json(
      { error: { code: 'PREVIEW_FAILED', message: 'Không xem trước được. Thử lại sau.' } },
      { status: 500 },
    );
  }
}
