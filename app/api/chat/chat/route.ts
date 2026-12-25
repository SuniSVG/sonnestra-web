import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { chatBodySchema } from '@/lib/artes-chat/validate';
import { ArtesError } from '@/lib/artes-chat/errors';
import { jsonError } from '@/lib/artes-chat/http';
import { allowChat } from '@/lib/artes-chat/rate-limit';
import { deriveTitle } from '@/lib/artes-chat/title';
import { enqueueJob } from '@/lib/artes-chat/enqueue';
import { errorCodeForEnqueue } from '@/lib/artes-chat/diagnose';
import { bindUsage, claimUsage, releaseUsage } from '@/lib/artes-chat/billing';
import { pushTrainEvents, type TrainEvent } from '@/lib/artes-chat/train-log';
import {
  allocateSeq, createConversation, estimateTokens, finishMessage, getConversation,
  insertMessage, prepareEdit, supersedeLastAssistant,
} from '@/lib/artes-chat/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/chat/chat
 *   Ghi câu hỏi vào Supabase, tạo tin trợ lý ở trạng thái pending, đưa vào hàng
 *   xử lý rồi trả về NGAY (202). Câu trả lời được worker ghi vào cùng bảng.
 *   Trình duyệt chỉ đọc lại từ database (GET /api/chat/conversations/:id).
 *
 * Mọi thay đổi (tin mới, tạo lại, sửa) cũng được gửi sang VPS huấn luyện (không chặn phản hồi).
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

  const attachments = 'attachments' in body ? (body.attachments ?? []) : [];

  // Giữ lượt TRƯỚC mọi thay đổi, để hết token thì câu trả lời cũ không bị thay thế.
  let claimId: string | null = null;
  try {
    claimId = await claimUsage(user, 'chat');
    const train: TrainEvent[] = [];
    const now = () => new Date().toISOString();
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
      train.push({
        kind: 'message', id: sup.supersededId, conversationId, userId: user.id, seq: sup.supersededSeq, role: 'assistant',
        content: sup.supersededContent, status: 'superseded', parentId: sup.userMessageId, replacesId: null,
        errorCode: null, latencyMs: null, createdAt: now(),
      });
    } else if ('editMessageId' in body) {
      const conv = await getConversation(user.id, body.conversationId);
      if (!conv) throw new ArtesError('not_found', 'conversation_not_found', 404);
      const prep = await prepareEdit(user.id, conv.id, body.editMessageId);
      if (!prep) throw new ArtesError('bad_request', 'edit_not_allowed', 400);
      for (const s of prep.superseded) {
        train.push({
          kind: 'message', id: s.id, conversationId: conv.id, userId: user.id, seq: s.seq,
          role: s.role === 'user' ? 'user' : 'assistant', content: s.content, status: 'superseded',
          parentId: s.parent_id, replacesId: null, errorCode: null, latencyMs: null, createdAt: now(),
        });
      }
      conversationId = conv.id;
      title = conv.title;
      const userSeq = await allocateSeq(user.id, conversationId);
      userMessageId = await insertMessage({
        userId: user.id,
        conversationId,
        seq: userSeq,
        role: 'user',
        content: body.message,
        status: 'complete',
        tokensInEst: estimateTokens(body.message),
        attachments,
        replacesId: body.editMessageId,
      });
      train.push({
        kind: 'message', id: userMessageId, conversationId, userId: user.id, seq: userSeq, role: 'user',
        content: body.message, status: 'complete', parentId: null, replacesId: body.editMessageId,
        errorCode: null, latencyMs: null, createdAt: now(),
      });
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
        train.push({
          kind: 'conversation', id: conv.id, userId: user.id, title: conv.title, archived: false,
          deleted: false, createdAt: conv.createdAt, updatedAt: conv.updatedAt,
        });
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
        attachments,
      });
      train.push({
        kind: 'message', id: userMessageId, conversationId, userId: user.id, seq: userSeq, role: 'user',
        content: body.message, status: 'complete', parentId: null, replacesId: null,
        errorCode: null, latencyMs: null, createdAt: now(),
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

    await bindUsage(claimId, assistantMessageId);

    const queued = await enqueueJob(assistantMessageId);
    if (queued !== 'queued') {
      await finishMessage(user.id, assistantMessageId, {
        content: '',
        status: 'error',
        errorCode: errorCodeForEnqueue(queued),
      });
    }

    // Gửi sang VPS huấn luyện: không chờ quá lâu, lỗi chỉ ghi log.
    await pushTrainEvents(train).catch(() => false);

    return NextResponse.json(
      { conversationId, userMessageId, assistantMessageId, title },
      { status: 202, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    await releaseUsage(claimId);
    return jsonError(err instanceof ArtesError ? err.code : 'internal');
  }
}
