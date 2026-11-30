import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { clientIp } from '@/lib/http/client-ip';

/**
 * Giới hạn tần suất dùng chung giữa mọi instance (bảng + hàm consume_rate_limit, migration 030).
 * Lỗi kết nối tới DB thì cho qua và ghi log, để một sự cố DB không làm sập toàn bộ API.
 */
export async function consumeRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  try {
    const { data, error } = await getSupabaseAdmin().rpc('consume_rate_limit', {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error || !Array.isArray(data) || data.length === 0) {
      console.error('[rate-limit] không đọc được bộ đếm:', error?.message);
      return { allowed: true, retryAfterSeconds: 0 };
    }
    const row = data[0] as { allowed: boolean; reset_seconds: number };
    return { allowed: row.allowed, retryAfterSeconds: row.reset_seconds };
  } catch (err) {
    console.error('[rate-limit] lỗi:', err instanceof Error ? err.message : err);
    return { allowed: true, retryAfterSeconds: 0 };
  }
}

/**
 * Trả 429 nếu IP vượt giới hạn, ngược lại trả null. Dùng ở đầu handler:
 *   const limited = await enforceIpLimit(req, 'webhook-sepay', 120, 60);
 *   if (limited) return limited;
 */
export async function enforceIpLimit(
  req: NextRequest,
  bucket: string,
  limit: number,
  windowSeconds: number
): Promise<NextResponse | null> {
  const ip = clientIp(req.headers) ?? 'unknown';
  const result = await consumeRateLimit(`ip:${bucket}:${ip}`, limit, windowSeconds);
  if (result.allowed) return null;
  return NextResponse.json(
    { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.' } },
    { status: 429, headers: { 'Retry-After': String(Math.max(result.retryAfterSeconds, 1)), 'Cache-Control': 'no-store' } }
  );
}

/** Giới hạn theo tài khoản (dùng sau khi đã xác thực). */
export async function enforceUserLimit(
  userId: string,
  bucket: string,
  limit: number,
  windowSeconds: number
): Promise<NextResponse | null> {
  const result = await consumeRateLimit(`user:${bucket}:${userId}`, limit, windowSeconds);
  if (result.allowed) return null;
  return NextResponse.json(
    { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.' } },
    { status: 429, headers: { 'Retry-After': String(Math.max(result.retryAfterSeconds, 1)), 'Cache-Control': 'no-store' } }
  );
}
