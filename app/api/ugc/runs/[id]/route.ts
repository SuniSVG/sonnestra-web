import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { getUgcRun } from '@/lib/db/ugc';
import { presentUgcVideo } from '@/lib/ugc/present';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Mã lượt không hợp lệ' } }, { status: 400 });
  }

  const found = await getUgcRun(auth.user.id, id);
  if (!found) {
    return NextResponse.json({ error: { code: 'RUN_NOT_FOUND', message: 'Không tìm thấy lượt' } }, { status: 404 });
  }
  return NextResponse.json({
    run: { id: found.run.id, demo: found.run.is_demo, startFee: found.run.start_fee, createdAt: found.run.created_at },
    videos: found.videos.map((v) => presentUgcVideo(v)),
  });
}
