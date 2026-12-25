import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { jsonError } from '@/lib/artes-chat/http';
import { freeChatLeft } from '@/lib/artes-chat/billing';
import { ARTES_BILLING } from '@/config/artes-billing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return jsonError('unauthorized');
  try {
    const body = {
      unlimited: user.role === 'admin',
      freeLeft: await freeChatLeft(user.id),
      freePerDay: ARTES_BILLING.freeChatPerDay,
      tokensPerChat: ARTES_BILLING.tokensPerChat,
    };
    return NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return jsonError('internal');
  }
}
