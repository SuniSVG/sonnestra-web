import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { jsonError } from '@/lib/artes-chat/http';
import { uuidSchema } from '@/lib/artes-chat/validate';
import { ArtesError } from '@/lib/artes-chat/errors';
import { pushTrainEvents } from '@/lib/artes-chat/train-log';
import { stopMessage } from '@/lib/artes-chat/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/artes-chat/messages/:id/stop
 * Đánh dấu tin trợ lý là đã dừng. Worker đến sau sẽ không ghi đè (xem finishMessage).
 * Lưu ý: yêu cầu phía Gradio có thể vẫn chạy nốt trên Space, nhưng kết quả bị bỏ.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');
  const { id: raw } = await ctx.params;
  const parsed = uuidSchema.safeParse(raw);
  if (!parsed.success) return jsonError('not_found');

  try {
    const row = await stopMessage(user.id, parsed.data);
    if (!row) return NextResponse.json({ stopped: false }, { headers: { 'Cache-Control': 'no-store' } });

    await pushTrainEvents([{
      kind: 'message', id: row.id, conversationId: row.conversationId, userId: user.id, seq: row.seq,
      role: 'assistant', content: row.content, status: 'stopped', parentId: row.parentId, replacesId: null,
      errorCode: null, latencyMs: null, createdAt: new Date().toISOString(),
    }]).catch(() => false);

    return NextResponse.json({ stopped: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return jsonError(err instanceof ArtesError ? err.code : 'internal');
  }
}
