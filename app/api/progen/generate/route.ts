import { NextRequest, NextResponse } from 'next/server';
import { bridgeJson, progenAccess, progenGenerateSchema } from '@/lib/progen/bridge';
import { customerGenerate } from '@/lib/progen/customer';

export const dynamic = 'force-dynamic';

/**
 * Gửi một yêu cầu tạo video/ảnh tới bridge (project do bridge xoay vòng).
 * Khách: chỉ video, luôn gửi thật, trừ credit theo thời lượng, lỗi thì hoàn credit.
 * Admin: như trước (video hoặc ảnh, có thể kiểm tra trước 0 credit).
 */
export async function POST(req: NextRequest) {
  const access = await progenAccess(req);
  if ('denied' in access) return access.denied;

  if (!(req.headers.get('content-type') ?? '').startsWith('application/json')) {
    return NextResponse.json({ ok: false, code: 'BAD_CONTENT_TYPE', message: 'Cần Content-Type: application/json' }, { status: 415 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false, code: 'BAD_JSON', message: 'Dữ liệu không phải JSON' }, { status: 400 });
  }

  const parsed = progenGenerateSchema.safeParse(raw);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ';
    return NextResponse.json({ ok: false, code: 'INVALID_INPUT', message }, { status: 400 });
  }

  const input = parsed.data;
  if (!access.isAdmin) {
    return customerGenerate(access.userId, input);
  }

  // Chỉ chuyển các trường mà Progen cần; output_dir do server tự quyết định.
  const payload =
    input.kind === 'video'
      ? {
          kind: 'video',
          prompt: input.prompt,
          model: input.model,
          ratio: input.ratio,
          duration: input.duration,
          reference_ids: input.reference_ids,
          auto_confirm: input.auto_confirm,
        }
      : {
          kind: 'image',
          prompt: input.prompt,
          model: input.model,
          ratio: input.ratio,
          count: input.count ?? 1,
          reference_ids: input.reference_ids,
          auto_confirm: input.auto_confirm,
        };

  return bridgeJson('/api/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
