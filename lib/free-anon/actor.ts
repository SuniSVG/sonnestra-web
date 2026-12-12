import { createHash, randomUUID } from 'crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { getServerAuthUser } from '@/lib/supabase/server';

/** Cookie ngẫu nhiên định danh thiết bị khách. Chỉ lưu UUID, không chứa thông tin cá nhân. */
export const FREE_DEVICE_COOKIE = 'sn_free_device';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export type FreeActor =
  | { mode: 'user'; userId: string; rateKey: string }
  | {
      mode: 'guest';
      rateKey: string;
      /** Khóa đã băm của thiết bị và của IP, dùng để đếm lượt */
      deviceKey: string;
      ipKey: string;
      /** Có giá trị khi thiết bị mới, cần ghi cookie vào phản hồi */
      newDeviceId?: string;
    };

/** Băm có muối để khóa đếm không lộ IP hoặc mã thiết bị gốc trong cơ sở dữ liệu. */
export function hashKey(kind: 'device' | 'ip', value: string): string {
  const salt = process.env.SUPABASE_SECRET_KEY ?? 'sonnestra-free';
  return createHash('sha256').update(`${salt}|${kind}|${value}`).digest('hex');
}

/** IP của người dùng. Netlify đặt header x-nf-client-connection-ip, nên ưu tiên header này. */
export function clientIp(req: NextRequest): string {
  const nf = req.headers.get('x-nf-client-connection-ip');
  if (nf) return nf.trim();
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

/**
 * Xác định người đang dùng tính năng miễn phí:
 * - Đã đăng nhập và xác nhận email: tính theo tài khoản (hạn mức của thành viên).
 * - Chưa đăng nhập: tính theo thiết bị (cookie) và theo IP, cấp hạn mức của khách.
 */
export async function resolveFreeActor(req: NextRequest): Promise<FreeActor> {
  const auth = await getServerAuthUser(req);
  if (auth && auth.emailConfirmed) {
    return { mode: 'user', userId: auth.id, rateKey: `user:${auth.id}` };
  }

  const cookie = req.cookies.get(FREE_DEVICE_COOKIE)?.value;
  const existing = cookie && UUID_RE.test(cookie) ? cookie : undefined;
  const deviceId = existing ?? randomUUID();
  const deviceKey = hashKey('device', deviceId);
  return {
    mode: 'guest',
    rateKey: `guest:${deviceKey}`,
    deviceKey,
    ipKey: hashKey('ip', clientIp(req)),
    newDeviceId: existing ? undefined : deviceId,
  };
}

/** Ghi cookie thiết bị vào phản hồi khi khách mới lần đầu dùng tính năng. */
export function withDeviceCookie<T extends NextResponse>(res: T, actor: FreeActor): T {
  if (actor.mode === 'guest' && actor.newDeviceId) {
    res.cookies.set(FREE_DEVICE_COOKIE, actor.newDeviceId, {
      path: '/',
      maxAge: COOKIE_MAX_AGE,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
  }
  return res;
}
