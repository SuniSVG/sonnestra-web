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

/** Độ dài đúng của một khóa: "snk_" + 43 ký tự. */
export const API_KEY_LENGTH = API_KEY_PREFIX.length + 43;

/**
 * Làm sạch chuỗi khóa người dùng dán vào: bỏ BOM, ký tự rộng bằng 0, khoảng trắng và dấu bao ngoài
 * ("..." '...' <...>). Các lỗi này hay gặp khi đọc khóa từ tệp bằng PowerShell hoặc copy từ chat.
 */
export function normalizeApiKeyInput(raw: string): string {
  let k = raw.replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').trim();
  for (let i = 0; i < 2; i += 1) {
    const m = /^(?:"([^"]*)"|'([^']*)'|<([^<>]*)>|`([^`]*)`)$/.exec(k);
    if (!m) break;
    k = (m[1] ?? m[2] ?? m[3] ?? m[4] ?? '').trim();
  }
  return k;
}

export type ApiKeyRead =
  | { ok: true; key: string }
  | { ok: false; reason: 'missing' | 'malformed'; length: number };

/** Header nào cũng được: Authorization (Bearer / Token / ApiKey / khóa trần) hoặc X-API-Key. */
const SCHEME_RE = /^(?:bearer|token|apikey|api-key)\s+(.+)$/i;

/**
 * Đọc khóa từ yêu cầu, linh hoạt hơn readBearerKey để app khác và script dùng được:
 *   Authorization: Bearer snk_...   (chuẩn)
 *   Authorization: snk_...          (không có scheme)
 *   X-API-Key: snk_...              (hoặc Api-Key)
 * Không bao giờ trả khóa trong thông báo lỗi, chỉ trả độ dài để chẩn đoán.
 */
export function readApiKey(headers: { get(name: string): string | null }): ApiKeyRead {
  const candidates: string[] = [];
  const auth = headers.get('authorization');
  if (auth && auth.trim()) {
    const norm = normalizeApiKeyInput(auth);
    const m = SCHEME_RE.exec(norm);
    candidates.push(m ? normalizeApiKeyInput(m[1]) : norm);
  }
  for (const name of ['x-api-key', 'api-key', 'x-sonnestra-key']) {
    const v = headers.get(name);
    if (v && v.trim()) candidates.push(normalizeApiKeyInput(v));
  }
  if (candidates.length === 0) return { ok: false, reason: 'missing', length: 0 };
  const good = candidates.find((c) => isWellFormedApiKey(c));
  if (good) return { ok: true, key: good };
  return { ok: false, reason: 'malformed', length: candidates[0].length };
}
