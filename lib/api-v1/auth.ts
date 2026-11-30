import type { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '../rate-limit';
import { enforceIpLimit } from '../security/ip-rate-limit';
import { getSupabaseAdmin } from '../supabase/server';
import { API_KEY_LENGTH, hashApiKey, readApiKey } from './key-format';
import { apiError } from './respond';

export interface ApiKeyContext {
  userId: string;
  keyId: string;
}

/** Giới hạn: 60 yêu cầu/phút cho mỗi khóa (đếm trong bộ nhớ từng instance). */
export const API_RATE_LIMIT = 60;
export const API_RATE_WINDOW_MS = 60 * 1000;

/**
 * Xác thực yêu cầu của API riêng bằng API key (Authorization: Bearer snk_... hoặc X-API-Key).
 * Không đọc cookie phiên, nên client ngoài trình duyệt dùng được.
 */
export async function requireApiKey(
  req: NextRequest
): Promise<{ ctx: ApiKeyContext } | { response: NextResponse }> {
  // Giới hạn theo IP trước khi tra cứu khóa trong DB: chặn dò khóa và flood, khóa hợp lệ không bị ảnh hưởng
  const ipLimited = await enforceIpLimit(req, 'api-v1', 300, 60);
  if (ipLimited) return { response: ipLimited };
  const read = readApiKey(req.headers);
  if (!read.ok) {
    const challenge = { 'WWW-Authenticate': 'Bearer realm="sonnestra"' };
    return {
      response:
        read.reason === 'missing'
          ? apiError(
              401,
              'UNAUTHORIZED',
              'Missing API key. Send the header: Authorization: Bearer snk_... (or X-API-Key: snk_...).',
              challenge
            )
          : apiError(
              401,
              'UNAUTHORIZED',
              `The API key is malformed: it must start with snk_ and be ${API_KEY_LENGTH} characters long (received ${read.length}). Check for a truncated paste or extra characters.`,
              challenge
            ),
    };
  }
  const key = read.key;

  const { data, error } = await getSupabaseAdmin()
    .from('api_keys')
    .select('id, user_id')
    .eq('key_hash', hashApiKey(key))
    .is('revoked_at', null)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    return { response: apiError(401, 'UNAUTHORIZED', 'The API key is invalid or has been revoked.') };
  }

  const rate = checkRateLimit(`apiv1:${data.id}`, API_RATE_LIMIT, API_RATE_WINDOW_MS);
  if (!rate.success) {
    const retry = String(Math.ceil(rate.resetInMs / 1000));
    return {
      response: apiError(
        429,
        'RATE_LIMIT_EXCEEDED',
        `Too many requests. Try again in ${retry} seconds.`,
        { 'Retry-After': retry }
      ),
    };
  }

  // Ghi nhận lần dùng gần nhất, không chờ và không làm hỏng yêu cầu nếu lỗi
  void getSupabaseAdmin()
    .from('api_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', data.id)
    .then(
      () => undefined,
      () => undefined
    );

  return { ctx: { userId: data.user_id, keyId: data.id } };
}
