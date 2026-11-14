import { NextRequest, NextResponse } from 'next/server';
import { requireServerAdmin } from '@/lib/supabase/server';
import { checkUgcVps, getUgcVpsConfig } from '@/lib/ugc/vps';

/** Kiểm tra kết nối VPS UGC. Chỉ admin. */
export async function GET(req: NextRequest) {
  const auth = await requireServerAdmin(req);
  if ('response' in auth) return auth.response;

  const cfg = getUgcVpsConfig();
  if (!cfg) {
    return NextResponse.json(
      { ok: false, error: 'VPS_NOT_CONFIGURED' },
      { status: 503 }
    );
  }

  const result = await checkUgcVps(cfg);
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
