import { NextRequest, NextResponse } from 'next/server';
import { bridgeJson, isValidJobId, progenAccess, SAFE_HEADERS } from '@/lib/progen/bridge';
import { customerView, getRow, syncRows } from '@/lib/progen/customer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const access = await progenAccess(req);
  if ('denied' in access) return access.denied;
  const { id } = await params;
  if (!isValidJobId(id)) {
    return NextResponse.json({ ok: false, code: 'BAD_JOB_ID', message: 'Mã job không hợp lệ' }, { status: 400 });
  }
  if (access.isAdmin) return bridgeJson(`/api/jobs/${id}`);

  try {
    const row = await getRow(access.userId, id);
    if (!row) {
      return NextResponse.json({ ok: false, code: 'NOT_FOUND', message: 'Không tìm thấy yêu cầu' }, { status: 404, headers: SAFE_HEADERS });
    }
    const [synced] = await syncRows([row]);
    return NextResponse.json({ ok: true, job: customerView(synced ?? row) }, { headers: SAFE_HEADERS });
  } catch {
    return NextResponse.json({ ok: false, code: 'SERVER_ERROR', message: 'Không tải được yêu cầu. Vui lòng thử lại.' }, { status: 500, headers: SAFE_HEADERS });
  }
}
