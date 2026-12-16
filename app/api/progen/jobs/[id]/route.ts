import { NextRequest, NextResponse } from 'next/server';
import { bridgeJson, guardProgen, isValidJobId } from '@/lib/progen/bridge';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guardProgen(req);
  if (denied) return denied;
  const { id } = await params;
  if (!isValidJobId(id)) {
    return NextResponse.json({ ok: false, code: 'BAD_JOB_ID', message: 'Mã job không hợp lệ' }, { status: 400 });
  }
  return bridgeJson(`/api/jobs/${id}`);
}
