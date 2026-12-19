import { NextRequest, NextResponse } from 'next/server';
import { getJobById } from '@/lib/db';
import { requireServerUser, getSupabaseAdmin } from '@/lib/supabase/server';
import { generateMediaUrl } from '@/lib/storage';
import { checkRateLimit } from '@/lib/rate-limit';
import { lookbookVideoCreditCost, type LookGraphInput } from '@/lib/lookbook-graph';
import { dispatchToN8n } from '@/lib/n8n';
import { env } from '@/lib/env';

type Item = { nodeId?: string; kind?: string; outfit?: string; file?: string; error?: string; skipped?: boolean };
type GraphNode = { id: string; type: string; params: Record<string, unknown> };

function itemsOf(resultText: string | null | undefined): Item[] {
  if (!resultText) return [];
  try {
    const parsed = JSON.parse(resultText);
    return Array.isArray(parsed?.items) ? (parsed.items as Item[]) : [];
  } catch {
    return [];
  }
}

/**
 * Gửi lookbook sang n8n để dựng phim chuyên nghiệp từ các ảnh đã tạo.
 * Credit video đã trừ lúc tạo lookbook, nên endpoint này không trừ thêm.
 * Chỉ một yêu cầu được gửi cho mỗi lookbook; nếu thất bại thì được gửi lại.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireServerUser(req);
  if ('response' in authResult) return authResult.response;
  const { user } = authResult;

  const rate = checkRateLimit(`film:${user.id}`, 3, 60 * 1000);
  if (!rate.success) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMIT_EXCEEDED', message: `Vui lòng đợi ${Math.ceil(rate.resetInMs / 1000)} giây.` } },
      { status: 429 }
    );
  }

  const { id } = await params;
  const job = await getJobById(id);
  if (!job || !job.options?.lookbook) {
    return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy lookbook này' } }, { status: 404 });
  }
  if (job.user_id !== user.id) {
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Bạn không có quyền với lookbook này' } }, { status: 403 });
  }
  if (job.status !== 'done') {
    return NextResponse.json({ error: { code: 'LOOKBOOK_NOT_READY', message: 'Hãy đợi lookbook tạo xong ảnh rồi mới dựng phim.' } }, { status: 409 });
  }

  const lookbook = job.options.lookbook as unknown as { graph?: { nodes: GraphNode[] }; outfits?: string[] };
  const nodes = lookbook.graph?.nodes ?? [];
  const videoNodes = nodes.filter((n) => n.type === 'video');
  if (videoNodes.length === 0) {
    return NextResponse.json({ error: { code: 'NO_VIDEO_NODE', message: 'Lookbook chưa có node Tạo video nào.' } }, { status: 400 });
  }

  const stills = itemsOf(job.result_text).filter((it) => it.file && !it.error && !it.skipped);
  if (stills.length === 0) {
    return NextResponse.json({ error: { code: 'NO_STILLS', message: 'Không có ảnh nào để dựng phim.' } }, { status: 409 });
  }

  const filmCost = lookbookVideoCreditCost(lookbook.graph as unknown as LookGraphInput);
  if (filmCost <= 0) {
    return NextResponse.json({ error: { code: 'NO_VIDEO_NODE', message: 'Lookbook chưa có node Tạo video nào.' } }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const requestedAt = new Date().toISOString();
  const { data: claimed, error: claimError } = await admin.rpc('claim_film_dispatch', {
    p_job_id: job.id,
    p_user_id: user.id,
    p_film: { status: 'queued', requestedAt, videos: [], error: null },
  });
  if (claimError) {
    console.error('[lookbook film] claim:', claimError.message);
    return NextResponse.json({ error: { code: 'DB', message: 'Không gửi được yêu cầu dựng phim.' } }, { status: 500 });
  }
  if (!claimed) {
    return NextResponse.json(
      { error: { code: 'FILM_ALREADY_REQUESTED', message: 'Lookbook này đã có yêu cầu dựng phim.' } },
      { status: 409 }
    );
  }

  // Thu phí dựng phim trước khi gửi n8n. Không đủ token thì đánh dấu failed để người dùng thử lại sau khi nạp.
  const { error: chargeError } = await admin.rpc('charge_film', {
    p_job_id: job.id,
    p_user_id: user.id,
    p_cost: filmCost,
  });
  if (chargeError) {
    const insufficient = chargeError.message.includes('INSUFFICIENT_CREDITS');
    await admin.rpc('patch_film_state', {
      p_job_id: job.id,
      p_patch: { status: 'failed', error: insufficient ? 'INSUFFICIENT_CREDITS' : 'CHARGE_FAILED', updatedAt: new Date().toISOString() },
    });
    if (insufficient) {
      return NextResponse.json(
        { error: { code: 'INSUFFICIENT_CREDITS', message: `Không đủ token để dựng phim (cần ${filmCost} token). Vui lòng nạp thêm.` } },
        { status: 402 }
      );
    }
    console.error('[lookbook film] charge:', chargeError.message);
    return NextResponse.json({ error: { code: 'DB', message: 'Không trừ được token dựng phim.' } }, { status: 500 });
  }

  const aspectRatio = (job.options as unknown as { aspectRatio?: string }).aspectRatio ?? null;
  const style = (job.options as unknown as { style?: string }).style ?? null;

  const result = await dispatchToN8n({
    event: 'lookbook.film.requested',
    jobId: job.id,
    callbackUrl: `${env.APP_URL.replace(/\/$/, '')}/api/webhooks/n8n`,
    brief: {
      prompt: job.prompt,
      aspectRatio,
      style,
      outfits: lookbook.outfits ?? [],
      videoNodes: videoNodes.map((n) => ({
        nodeId: n.id,
        duration: n.params.duration ?? '5s',
        resolution: n.params.resolution ?? '720p',
        motion: n.params.motion ?? '',
      })),
    },
    stills: stills.map((it) => ({
      nodeId: it.nodeId ?? null,
      kind: it.kind ?? null,
      outfit: it.outfit ?? null,
      url: generateMediaUrl(it.file!),
    })),
  });

  if (!result.ok) {
    // Gửi thất bại: hoàn token đã trừ rồi ghi trạng thái để người dùng gửi lại.
    await admin.rpc('refund_film', { p_job_id: job.id, p_user_id: user.id });
    await admin.rpc('patch_film_state', {
      p_job_id: job.id,
      p_patch: { status: 'failed', error: result.error, updatedAt: new Date().toISOString() },
    });
    return NextResponse.json(
      { error: { code: 'FILM_DISPATCH_FAILED', message: 'Chưa kết nối được hệ thống dựng phim. Vui lòng thử lại sau.' } },
      { status: 502 }
    );
  }

  return NextResponse.json({ success: true, status: 'queued', charged: filmCost }, { status: 202 });
}
