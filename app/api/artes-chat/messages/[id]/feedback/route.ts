import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { jsonError } from '@/lib/artes-chat/http';
import { allowFeedback } from '@/lib/artes-chat/rate-limit';
import { feedbackBodySchema, uuidSchema } from '@/lib/artes-chat/validate';
import { ArtesError } from '@/lib/artes-chat/errors';
import { isRateable } from '@/lib/artes-chat/status';
import { pushTrainEvents } from '@/lib/artes-chat/train-log';
import { deleteFeedback, getOwnAssistantMessage, upsertFeedback } from '@/lib/artes-chat/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

async function resolveId(ctx: Ctx): Promise<string | null> {
  const { id } = await ctx.params;
  const ok = uuidSchema.safeParse(id);
  return ok.success ? ok.data : null;
}

/**
 * PUT /api/artes-chat/messages/:id/feedback
 *   { rating: 'like'|'dislike', reasons?, comment?, correctedText? }
 * Thích không kèm lý do. Không thích có thể kèm lý do, ghi chú và câu trả lời mong muốn.
 */
export async function PUT(req: NextRequest, ctx: Ctx) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');
  if (!allowFeedback(user.id)) return jsonError('rate_limited');
  const id = await resolveId(ctx);
  if (!id) return jsonError('not_found');

  let body;
  try {
    body = feedbackBodySchema.parse(await req.json());
  } catch {
    return jsonError('bad_request');
  }

  try {
    const msg = await getOwnAssistantMessage(user.id, id);
    if (!msg) return jsonError('not_found');
    if (!isRateable(msg.status)) return jsonError('bad_request');

    const isLike = body.rating === 'like';
    const feedback = await upsertFeedback(user.id, msg.conversationId, msg.id, {
      rating: body.rating,
      reasons: isLike ? [] : body.reasons,
      comment: isLike ? '' : body.comment,
      correctedText: isLike ? null : body.correctedText?.trim() || null,
    });

    await pushTrainEvents([{
      kind: 'feedback',
      id: `${msg.id}:${user.id}`,
      messageId: msg.id,
      conversationId: msg.conversationId,
      userId: user.id,
      rating: feedback.rating,
      reasons: feedback.reasons,
      comment: feedback.comment,
      correctedText: feedback.correctedText,
      deleted: false,
      updatedAt: feedback.updatedAt,
    }]).catch(() => false);

    return NextResponse.json({ feedback }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return jsonError(err instanceof ArtesError ? err.code : 'internal');
  }
}

/** DELETE /api/artes-chat/messages/:id/feedback — bỏ phản hồi. */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');
  const id = await resolveId(ctx);
  if (!id) return jsonError('not_found');

  try {
    const msg = await getOwnAssistantMessage(user.id, id);
    if (!msg) return jsonError('not_found');
    const ok = await deleteFeedback(user.id, msg.id);
    if (ok) {
      await pushTrainEvents([{
        kind: 'feedback', id: `${msg.id}:${user.id}`, messageId: msg.id, conversationId: msg.conversationId,
        userId: user.id, rating: null, reasons: [], comment: '', correctedText: null, deleted: true,
        updatedAt: new Date().toISOString(),
      }]).catch(() => false);
    }
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return jsonError(err instanceof ArtesError ? err.code : 'internal');
  }
}
