import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyN8nSignature, N8N_SIGNATURE_HEADER, N8N_TIMESTAMP_HEADER } from '@/lib/n8n';
import { getUgcVpsConfig } from '@/lib/ugc/vps';
import { expectedUgcOutputKey } from '@/lib/ugc/present';
import { getUgcVideoById, markUgcVideoReady, refundUgcVideo, UgcDbError } from '@/lib/db/ugc';

const callbackSchema = z.discriminatedUnion('status', [
  z.object({
    videoId: z.string().uuid(),
    status: z.literal('ready'),
    outputKey: z.string().min(1).max(300),
  }),
  z.object({
    videoId: z.string().uuid(),
    status: z.literal('failed'),
    error: z.string().max(300).optional(),
  }),
]);

/**
 * VPS báo video UGC đã xong hoặc lỗi. Ký HMAC bằng UGC_VPS_SECRET, cùng cơ chế với n8n.
 * Lỗi thì hoàn token. Gọi lại nhiều lần vẫn an toàn.
 */
export async function POST(req: NextRequest) {
  const cfg = getUgcVpsConfig();
  if (!cfg) return NextResponse.json({ error: 'NOT_CONFIGURED' }, { status: 503 });

  const body = await req.text();
  const ok = verifyN8nSignature(
    body,
    req.headers.get(N8N_TIMESTAMP_HEADER),
    req.headers.get(N8N_SIGNATURE_HEADER),
    cfg.secret
  );
  if (!ok) return NextResponse.json({ error: 'BAD_SIGNATURE' }, { status: 401 });

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'BAD_JSON' }, { status: 400 });
  }
  const parsed = callbackSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });

  const video = await getUgcVideoById(parsed.data.videoId);
  if (!video) return NextResponse.json({ error: 'VIDEO_NOT_FOUND' }, { status: 404 });

  try {
    if (parsed.data.status === 'ready') {
      // Chỉ nhận đúng khóa file của video này. Không cho VPS ghi đè sang file của người khác.
      if (parsed.data.outputKey !== expectedUgcOutputKey(video.user_id, video.id)) {
        return NextResponse.json({ error: 'OUTPUT_KEY_MISMATCH' }, { status: 422 });
      }
      await markUgcVideoReady(video.id, parsed.data.outputKey);
      return NextResponse.json({ ok: true, status: 'ready' });
    }

    const refunded = await refundUgcVideo(video.id, `VPS_FAILED${parsed.data.error ? `: ${parsed.data.error}` : ''}`).catch((err) => {
      if (err instanceof UgcDbError && err.code === 'VIDEO_NOT_REFUNDABLE') return -1;
      throw err;
    });
    return NextResponse.json({ ok: true, status: 'refunded', refunded });
  } catch (err) {
    console.error('[ugc] callback failed', err);
    return NextResponse.json({ error: 'INTERNAL' }, { status: 500 });
  }
}
