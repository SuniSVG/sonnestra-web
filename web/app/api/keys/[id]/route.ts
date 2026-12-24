import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { revokeApiKey } from '@/lib/api-v1/keys';

/** DELETE /api/keys/{id}: thu hồi khóa. Các yêu cầu dùng khóa này sẽ bị 401 ngay sau đó. */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireServerUser(req);
    if ('response' in auth) return auth.response;

    const { id } = await params;
    const revoked = await revokeApiKey(auth.user.id, id);
    if (!revoked) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy API key này.' } }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[api/keys DELETE] lỗi:', err);
    return NextResponse.json({ error: { code: 'KEY_REVOKE_FAILED', message: 'Không thu hồi được API key.' } }, { status: 500 });
  }
}
