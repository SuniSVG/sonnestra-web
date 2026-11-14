import { createHash, randomBytes } from 'node:crypto';

/**
 * Định dạng và băm API key. Không import gì từ Supabase để test chạy được độc lập.
 * Khóa có dạng snk_ + 43 ký tự base64url (32 byte ngẫu nhiên).
 */

export const API_KEY_PREFIX = 'snk_';
const KEY_RE = /^snk_[A-Za-z0-9_-]{43}$/;

export function generateApiKey(): string {
  return API_KEY_PREFIX + randomBytes(32).toString('base64url');
}

export function isWellFormedApiKey(key: string): boolean {
  return KEY_RE.test(key);
}

export function hashApiKey(key: string): string {
  return createHash('sha256').update(key, 'utf8').digest('hex');
}

/** 12 ký tự đầu, dùng để hiển thị (ví dụ snk_AbC1xyz...). */
export function keyDisplayPrefix(key: string): string {
  return key.slice(0, 12);
}

/** Lấy khóa từ header "Authorization: Bearer <key>". Trả về null nếu sai định dạng. */
export function readBearerKey(header: string | null): string | null {
  if (!header) return null;
  const m = /^Bearer\s+(\S+)\s*$/i.exec(header);
  if (!m || !isWellFormedApiKey(m[1])) return null;
  return m[1];
}
