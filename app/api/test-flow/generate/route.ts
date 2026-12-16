import { NextRequest, NextResponse } from 'next/server';
import { bridgeJson, flowTestGenerateSchema, guardFlowTest } from '@/lib/test-flow/bridge';

export const dynamic = 'force-dynamic';

/** Gửi một yêu cầu tạo video/ảnh tới bridge (project_key + reference_ids, không có link project). Chỉ admin, chỉ khi SONNESTRA_FLOW_TEST_ENABLED=1. */
export async function POST(req: NextRequest) {
  const denied = await guardFlowTest(req);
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

  const parsed = flowTestGenerateSchema.safeParse(raw);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ';
    return NextResponse.json({ ok: false, code: 'INVALID_INPUT', message }, { status: 400 });
  }

  const input = parsed.data;
  // Chỉ chuyển các trường mà sonnestra-mcp cần; output_dir do server MCP tự quyết định.
  const payload =
    input.kind === 'video'
      ? {
          kind: 'video',
          prompt: input.prompt,
          model: input.model,
          ratio: input.ratio,
          duration: input.duration,
          project_key: input.project_key,
          reference_ids: input.reference_ids,
          auto_confirm: input.auto_confirm,
        }
      : {
          kind: 'image',
          prompt: input.prompt,
          model: input.model,
          ratio: input.ratio,
          count: input.count ?? 1,
          project_key: input.project_key,
          reference_ids: input.reference_ids,
          auto_confirm: input.auto_confirm,
        };

  return bridgeJson('/api/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
