import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { getUgcVpsConfig, submitUgcJob, ugcJobRequestSchema } from '@/lib/ugc/vps';
import { ugcVideoCost } from '@/lib/ugc/billing';
import {
  chargeUgcVideo,
  getUgcRun,
  markUgcVideoDemoReady,
  markUgcVideoDispatched,
  refundUgcVideo,
  UgcDbError,
} from '@/lib/db/ugc';
import { presentUgcVideo } from '@/lib/ugc/present';
import { UGC_DEMO_VIDEO_SRC } from '@/config/ugc';

const videoBodySchema = ugcJobRequestSchema.omit({ videoId: true });

/**
 * Bắt đầu một video trong lượt. Đây là lúc trừ token: 20 token mỗi 5 giây (làm tròn lên),
 * tính lại ở máy chủ từ durationSec. Nếu VPS không nhận việc, token được hoàn ngay.
 * Lượt demo không trừ token và trả về video mẫu.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  const userId = auth.user.id;
  const { id: runId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(runId)) {
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Mã lượt không hợp lệ' } }, { status: 400 });
  }

  const rate = checkRateLimit(`ugc-video:${userId}`, 30, 60_000);
  if (!rate.success) {
    return NextResponse.json({ error: { code: 'RATE_LIMITED', message: 'Gửi video quá nhanh. Thử lại sau ít phút.' } }, { status: 429 });
  }

  const parsed = videoBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message || 'Dữ liệu video không hợp lệ';
    return NextResponse.json({ error: { code: 'INVALID_INPUT', message: msg } }, { status: 400 });
  }
  const item = parsed.data;

  const found = await getUgcRun(userId, runId);
  if (!found) {
    return NextResponse.json({ error: { code: 'RUN_NOT_FOUND', message: 'Không tìm thấy lượt' } }, { status: 404 });
  }

  // Lượt demo: không trừ token, không gọi VPS
  if (found.run.is_demo) {
    try {
      const charged = await chargeUgcVideo({
        userId,
        runId,
        promptId: item.promptId,
        title: item.title,
        prompt: item.prompt,
        durationSec: item.durationSec,
        cost: 0,
      });
      await markUgcVideoDemoReady(charged.videoId, UGC_DEMO_VIDEO_SRC);
      const row = (await getUgcRun(userId, runId))?.videos.find((v) => v.id === charged.videoId);
      return NextResponse.json({ video: row ? presentUgcVideo(row) : null }, { status: 201 });
    } catch (err) {
      return dbErrorResponse(err);
    }
  }

  const cfg = getUgcVpsConfig();
  if (!cfg) {
    return NextResponse.json({ error: { code: 'VPS_NOT_CONFIGURED', message: 'Dịch vụ tạo video đang bảo trì. Chưa trừ token.' } }, { status: 503 });
  }

  const cost = ugcVideoCost(item.durationSec);
  let videoId: string;
  try {
    const charged = await chargeUgcVideo({
      userId,
      runId,
      promptId: item.promptId,
      title: item.title,
      prompt: item.prompt,
      durationSec: item.durationSec,
      cost,
    });
    videoId = charged.videoId;
  } catch (err) {
    return dbErrorResponse(err);
  }

  const sent = await submitUgcJob(cfg, { ...item, videoId });
  if (!sent.ok) {
    const refunded = await refundUgcVideo(videoId, `VPS_${sent.error}`).catch(() => 0);
    return NextResponse.json(
      {
        error: { code: sent.error, message: 'VPS chưa nhận được việc. Token đã được hoàn.' },
        refunded,
      },
      { status: sent.error === 'VPS_BUSY' ? 429 : 502 }
    );
  }

  await markUgcVideoDispatched(videoId);
  const row = (await getUgcRun(userId, runId))?.videos.find((v) => v.id === videoId);
  return NextResponse.json({ video: row ? presentUgcVideo(row) : null }, { status: 202 });
}

function dbErrorResponse(err: unknown) {
  if (err instanceof UgcDbError) {
    if (err.code === 'INSUFFICIENT_CREDITS') {
      return NextResponse.json({ error: { code: 'INSUFFICIENT_CREDITS', message: 'Không đủ token để bắt đầu video này.' } }, { status: 402 });
    }
    if (err.code === 'RUN_CLOSED' || err.code === 'RUN_NOT_FOUND') {
      return NextResponse.json({ error: { code: err.code, message: 'Lượt này không còn nhận video.' } }, { status: 409 });
    }
  }
  console.error('[ugc] video charge failed', err);
  return NextResponse.json({ error: { code: 'UGC_VIDEO_FAILED', message: 'Không bắt đầu được video. Thử lại sau.' } }, { status: 500 });
}
