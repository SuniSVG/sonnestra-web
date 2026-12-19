import { NextRequest, NextResponse } from 'next/server';
import { bridgeJson, progenAccess, SAFE_HEADERS } from '@/lib/progen/bridge';
import { customerView, listRows, syncRows } from '@/lib/progen/customer';

export const dynamic = 'force-dynamic';

/** Admin: toàn bộ việc trên VPS. Khách: chỉ việc của chính họ. */
export async function GET(req: NextRequest) {
  const access = await progenAccess(req);
  if ('denied' in access) return access.denied;
  if (access.isAdmin) return bridgeJson('/api/jobs');

  try {
    const rows = await listRows(access.userId);
    const synced = await syncRows(rows);
    return NextResponse.json({ ok: true, jobs: synced.map(customerView) }, { headers: SAFE_HEADERS });
  } catch {
    return NextResponse.json({ ok: false, code: 'SERVER_ERROR', message: 'Không tải được danh sách. Vui lòng thử lại.' }, { status: 500, headers: SAFE_HEADERS });
  }
}
