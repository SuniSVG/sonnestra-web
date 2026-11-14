import { NextRequest, NextResponse } from 'next/server';
import { requireServerAdmin } from '@/lib/supabase/server';
import { getUgcVpsConfig, submitUgcJob, ugcJobRequestSchema } from '@/lib/ugc/vps';

/** Gửi một việc tạo video UGC lên VPS. Chỉ admin: bản này chưa tính credit cho việc UGC. */
export async function POST(req: NextRequest) {
  const auth = await requireServerAdmin(req);
  if ('response' in auth) return auth.response;

  const cfg = getUgcVpsConfig();
  if (!cfg) {
    return NextResponse.json({ ok: false, error: 'VPS_NOT_CONFIGURED' }, { status: 503 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ugcJobRequestSchema.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message || 'Dữ liệu việc UGC không hợp lệ';
    return NextResponse.json({ ok: false, error: 'INVALID_INPUT', message: msg }, { status: 400 });
  }

  const result = await submitUgcJob(cfg, parsed.data);
  if (!result.ok) {
    const status = result.error === 'VPS_BUSY' ? 429 : 502;
    return NextResponse.json(result, { status });
  }
  return NextResponse.json(result, { status: 202 });
}
