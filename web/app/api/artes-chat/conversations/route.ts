import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { jsonError } from '@/lib/artes-chat/http';
import { listQuerySchema, createConversationSchema } from '@/lib/artes-chat/validate';
import { ARTES_CHAT } from '@/config/artes-chat';
import { ArtesError } from '@/lib/artes-chat/errors';
import { createConversation, listConversations } from '@/lib/artes-chat/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/artes-chat/conversations?q=&archived=0|1&limit= */
export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');

  const parsed = listQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return jsonError('bad_request');

  try {
    const items = await listConversations(user.id, {
      q: parsed.data.q || undefined,
      archived: parsed.data.archived === '1',
      limit: parsed.data.limit ?? ARTES_CHAT.listLimit,
    });
    return NextResponse.json({ items }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (err) {
    return jsonError(err instanceof ArtesError ? err.code : 'internal');
  }
}

/** POST /api/artes-chat/conversations  { title? } → tạo hội thoại rỗng (nút "Chat mới"). */
export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');

  let body: { title?: string } = {};
  try {
    const raw = await req.text();
    body = raw ? createConversationSchema.parse(JSON.parse(raw)) : {};
  } catch {
    return jsonError('bad_request');
  }

  try {
    const conversation = await createConversation(user.id, body.title);
    return NextResponse.json({ conversation }, { status: 201 });
  } catch (err) {
    return jsonError(err instanceof ArtesError ? err.code : 'internal');
  }
}
