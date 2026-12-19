import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { chatBodySchema } from '@/lib/artes-chat/validate';
import { ArtesError } from '@/lib/artes-chat/errors';
import { jsonError } from '@/lib/artes-chat/http';
import { allowChat } from '@/lib/artes-chat/rate-limit';
import { deriveTitle } from '@/lib/artes-chat/title';
import { enqueueJob } from '@/lib/artes-chat/enqueue';
import {
  allocateSeq, createConversation, estimateTokens, finishMessage, getConversation,
  insertMessage, supersedeLastAssistant,
} from '@/lib/artes-chat/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/artes-chat/chat
 *   Ghi câu hỏi vào Supabase, tạo tin trợ lý ở trạng thái pending, đưa vào hàng
 *   xử lý rồi trả về NGAY (202). Câu trả lời được worker ghi vào cùng bảng.
 *   Trình duyệt chỉ đọc lại từ database (GET /api/artes-chat/conversations/:id).
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');
  if (!allowChat(user.id)) return jsonError('rate_limited');

  let body;
  try {
    body = chatBodySchema.parse(await req.json());
  } catch {
    return jsonError('bad_request');
  }

  try {
    let conversationId: string;
    let userMessageId: string;
    let title: string;

    if ('regenerate' in body) {
      const conv = await getConversation(user.id, body.conversationId);
      if (!conv) throw new ArtesError('not_found', 'conversation_not_found', 404);
      const sup = await supersedeLastAssistant(user.id, body.conversationId);
      if (!sup) throw new ArtesError('bad_request', 'nothing_to_regenerate', 400);
      conversationId = conv.id;
      userMessageId = sup.userMessageId;
      title = conv.title;
    } else {
      if (body.conversationId) {
        const conv = await getConversation(user.id, body.conversationId);
        if (!conv) throw new ArtesError('not_found', 'conversation_not_found', 404);
        conversationId = conv.id;
        title = conv.title;
      } else {
        const conv = await createConversation(user.id, deriveTitle(body.message));
        conversationId = conv.id;
        title = conv.title;
      }
      const userSeq = await allocateSeq(user.id, conversationId);
      userMessageId = await insertMessage({
        userId: user.id,
        conversationId,
        seq: userSeq,
        role: 'user',
        content: body.message,
        status: 'complete',
        tokensInEst: estimateTokens(body.message),
      });
    }

    const assistantSeq = await allocateSeq(user.id, conversationId);
    const assistantMessageId = await insertMessage({
      userId: user.id,
      conversationId,
      seq: assistantSeq,
      role: 'assistant',
      content: '',
      status: 'pending',
      parentId: userMessageId,
    });

    const queued = await enqueueJob(assistantMessageId);
    if (!queued) {
      await finishMessage(user.id, assistantMessageId, {
        content: '',
        status: 'error',
        errorCode: 'upstream_unavailable',
      });
    }

    return NextResponse.json(
      { conversationId, userMessageId, assistantMessageId, title },
      { status: 202, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return jsonError(err instanceof ArtesError ? err.code : 'internal');
  }
}
