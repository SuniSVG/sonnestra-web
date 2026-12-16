import { NextRequest, NextResponse } from 'next/server';
import { bridgeJson, progenGenerateSchema, guardProgen } from '@/lib/progen/bridge';

export const dynamic = 'force-dynamic';

/** Gửi một yêu cầu tạo video/ảnh tới bridge (reference_ids; project do bridge xoay vòng). Chỉ admin, chỉ khi PROGEN_ENABLED=1. */
export async function POST(req: NextRequest) {
  const denied = await guardProgen(req);
  if (denied) return denied;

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
  // Chỉ chuyển các trường mà Progen cần; output_dir do server MCP tự quyết định.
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
