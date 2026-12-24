import { NextRequest, NextResponse } from 'next/server';
import { getJobById } from '@/lib/db';
import { generateMediaUrl } from '@/lib/storage';
import { requireServerUser } from '@/lib/supabase/server';
import { parseMinimalResult } from '@/lib/minimal-ads/contract';

/**
 * Trả về link có chữ ký (10 phút) của một cảnh trong job Minimal Ads.
 * Chỉ chủ job (hoặc admin) được xem. Không lộ đường dẫn file trên VPS.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; index: string }> },
) {
  try {
    const authResult = await requireServerUser(req);
    if ('response' in authResult) return authResult.response;
    const { user } = authResult;

    const { id, index } = await params;
    const job = await getJobById(id);
    if (!job || job.kind !== 'minimal_ads' || (job.user_id !== user.id && user.role !== 'admin')) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy cảnh này' } }, { status: 404 });
    }

    const result = parseMinimalResult(job.result_text);
    const shot = result?.shots.find((s) => String(s.index) === index);
    if (job.status !== 'done' || !shot) {
      return NextResponse.json({ error: { code: 'NOT_READY', message: 'Cảnh chưa sẵn sàng' } }, { status: 409 });
    }

    return NextResponse.redirect(generateMediaUrl(shot.key), 302);
  } catch (error) {
    console.error('[minimal-ads/shots] lỗi:', error);
    return NextResponse.json({ error: { code: 'SHOT_FAILED', message: 'Lỗi phục vụ cảnh' } }, { status: 500 });
  }
}
