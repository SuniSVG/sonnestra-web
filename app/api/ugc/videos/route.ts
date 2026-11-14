import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { listRecentUgcVideos } from '@/lib/db/ugc';
import { presentUgcVideo } from '@/lib/ugc/present';

/** Thư viện video của người dùng (mới nhất trước). Dùng để gắn video vào từng prompt. */
export async function GET(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  const rows = await listRecentUgcVideos(auth.user.id);
  return NextResponse.json({ videos: rows.map((r) => presentUgcVideo(r)) });
}
