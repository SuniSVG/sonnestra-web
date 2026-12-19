import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { jsonError } from '@/lib/artes-chat/http';
import { patchConversationSchema, uuidSchema } from '@/lib/artes-chat/validate';
import { ArtesError } from '@/lib/artes-chat/errors';
import {
  getConversation, listArtifacts, listFeedback, listMessages, softDeleteConversation, updateConversation,
} from '@/lib/artes-chat/repo';
import { pushTrainEvents } from '@/lib/artes-chat/train-log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

async function resolveId(ctx: Ctx): Promise<string | null> {
  const { id } = await ctx.params;
  const ok = uuidSchema.safeParse(id);
  return ok.success ? ok.data : null;
}

/** GET: hội thoại + toàn bộ tin nhắn + bảng. Không có quyền thì trả 404 (không lộ tồn tại). */
export async function GET(req: NextRequest, ctx: Ctx) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');
  const id = await resolveId(ctx);
  if (!id) return jsonError('not_found');

  try {
    const conversation = await getConversation(user.id, id);
    if (!conversation) return jsonError('not_found');
    const [messages, artifacts, feedback] = await Promise.all([
      listMessages(user.id, id),
      listArtifacts(user.id, id),
      listFeedback(user.id, id),
    ]);
    return NextResponse.json(
      { conversation, messages, artifacts, feedback },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (err) {
    return jsonError(err instanceof ArtesError ? err.code : 'internal');
  }
}

/** PATCH: đổi tên, ghim, lưu trữ. Chỉ nhận đúng các trường đã khai báo. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');
  const id = await resolveId(ctx);
  if (!id) return jsonError('not_found');

  let patch;
  try {
    patch = patchConversationSchema.parse(await req.json());
  } catch {
    return jsonError('bad_request');
  }

  try {
    const conversation = await updateConversation(user.id, id, patch);
    if (!conversation) return jsonError('not_found');
    await pushTrainEvents([{
      kind: 'conversation', id, userId: user.id, title: conversation.title,
      ...(patch.archived !== undefined ? { archived: patch.archived } : {}),
      deleted: false, createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    }]).catch(() => false);
    return NextResponse.json({ conversation });
  } catch (err) {
    return jsonError(err instanceof ArtesError ? err.code : 'internal');
  }
}

/** DELETE: xóa mềm. */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');
  const id = await resolveId(ctx);
  if (!id) return jsonError('not_found');

  try {
    const ok = await softDeleteConversation(user.id, id);
    if (!ok) return jsonError('not_found');
    await pushTrainEvents([{
      kind: 'conversation', id, userId: user.id, title: '', deleted: true,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    }]).catch(() => false);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return jsonError(err instanceof ArtesError ? err.code : 'internal');
  }
}
