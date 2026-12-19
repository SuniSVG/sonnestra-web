import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit } from '@/lib/rate-limit';
import { requireServerUser } from '@/lib/supabase/server';
import { ApiKeyLimitError, createApiKey, listApiKeys, MAX_ACTIVE_KEYS_PER_USER } from '@/lib/api-v1/keys';

/**
 * Quản lý API key của chính người dùng, xác thực bằng phiên trình duyệt.
 * (Không dùng API key để quản lý API key.)
 */

const createSchema = z.object({
  name: z.string().trim().min(1).max(60).default('Mặc định'),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireServerUser(req);
    if ('response' in auth) return auth.response;
    const keys = await listApiKeys(auth.user.id);
    return NextResponse.json({ keys, max: MAX_ACTIVE_KEYS_PER_USER }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[api/keys GET] lỗi:', err);
    return NextResponse.json({ error: { code: 'KEYS_FETCH_FAILED', message: 'Không tải được danh sách API key.' } }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireServerUser(req);
    if ('response' in auth) return auth.response;

    const rate = checkRateLimit(`apikey:${auth.user.id}`, 5, 60 * 1000);
    if (!rate.success) {
      return NextResponse.json(
        { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Tạo API key quá nhanh. Vui lòng thử lại sau ít phút.' } },
        { status: 429 }
      );
    }

    const raw = await req.json().catch(() => ({}));
    const parsed = createSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Tên khóa không hợp lệ' } },
        { status: 400 }
      );
    }

    const { key, row } = await createApiKey(auth.user.id, parsed.data.name);
    // Khóa gốc chỉ trả về một lần ở đây. Sau này chỉ còn key_prefix.
    return NextResponse.json(
      { key, id: row.id, name: row.name, key_prefix: row.key_prefix, created_at: row.created_at },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    if (err instanceof ApiKeyLimitError) {
      return NextResponse.json(
        { error: { code: 'KEY_LIMIT_REACHED', message: `Mỗi tài khoản tối đa ${MAX_ACTIVE_KEYS_PER_USER} API key đang dùng. Hãy thu hồi bớt khóa cũ.` } },
        { status: 409 }
      );
    }
    console.error('[api/keys POST] lỗi:', err);
    return NextResponse.json({ error: { code: 'KEY_CREATE_FAILED', message: 'Không tạo được API key.' } }, { status: 500 });
  }
}
