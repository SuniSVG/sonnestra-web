import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireServerUser } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { enhanceCharacterDescription } from '@/lib/character/enhance-gemini';
import { MAX_DESCRIPTION, MIN_DESCRIPTION } from '@/lib/character/neutral-prompt';

const bodySchema = z.object({
  description: z.string().min(MIN_DESCRIPTION).max(MAX_DESCRIPTION),
  framing: z.enum(['portrait', 'full', 'sheet']),
});

/**
 * POST /api/character/enhance: làm giàu mô tả nhân vật bằng Gemini (gemini-3.5-flash).
 * Yêu cầu đăng nhập. Luôn trả 200 với một mô tả dùng được; source = 'gemini' hoặc 'template' (dùng mô tả gốc).
 * Không trừ token: đây chỉ là bước viết prompt, ảnh vẫn tính phí như cũ.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireServerUser(req);
    if ('response' in auth) return auth.response;
    const { user } = auth;

    // 10 lần / phút / người dùng: đủ cho người viết prompt, không cho lạm dụng hạn mức Gemini
    const rate = checkRateLimit(`char-enhance:${user.id}`, 10, 60 * 1000);
    if (!rate.success) {
      return NextResponse.json(
        { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Bạn thao tác quá nhanh. Vui lòng đợi một chút rồi thử lại.' } },
        { status: 429 }
      );
    }

    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Mô tả nhân vật hoặc kiểu khung không hợp lệ.' } },
        { status: 400 }
      );
    }

    const result = await enhanceCharacterDescription(parsed.data);
    return NextResponse.json({ success: true, description: result.description, source: result.source });
  } catch (error: unknown) {
    console.error('[api/character/enhance]', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: { code: 'ENHANCE_FAILED', message: 'Không tối ưu được mô tả. Vui lòng thử lại.' } },
      { status: 500 }
    );
  }
}
