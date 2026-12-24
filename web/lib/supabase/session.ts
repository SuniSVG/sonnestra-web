import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { SUPABASE_AUTH_COOKIE } from './config';

/**
 * Tiện ích phiên đăng nhập dùng chung cho middleware và route phía máy chủ.
 *
 * Nguyên tắc: CHỈ một nơi được phép làm mới refresh token (trình duyệt, hoặc middleware khi tải
 * trang đầy đủ). Mọi nơi khác chỉ ĐỌC access token từ cookie và xác thực với Supabase, không bao giờ
 * làm mới. Nếu làm mới mà không ghi cookie trở lại, refresh token cũ bị đốt và trình duyệt
 * sẽ gặp lỗi refresh_token_already_used.
 */

export interface CookieLike {
  name: string;
  value: string;
}

const BASE64_PREFIX = 'base64-';
const COOKIE_NAME_PATTERN = new RegExp(`^${SUPABASE_AUTH_COOKIE}(\\.\\d+)?$`);

/** Cờ bảo mật chung cho cookie đăng nhập. */
export const AUTH_COOKIE_FLAGS = {
  path: '/',
  sameSite: 'lax' as const,
  secure: true,
  httpOnly: false,
};

function decodeBase64Url(input: string): string {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const binary = atob(b64 + pad);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function chunkOrder(name: string): number {
  if (name === SUPABASE_AUTH_COOKIE) return 0;
  const idx = Number(name.slice(SUPABASE_AUTH_COOKIE.length + 1));
  return Number.isFinite(idx) ? idx + 1 : Number.MAX_SAFE_INTEGER;
}

/** Lấy access token từ cookie phiên (hỗ trợ cookie bị chia nhỏ và định dạng base64url). */
export function readAccessToken(cookies: CookieLike[]): string | null {
  const parts = cookies.filter((c) => COOKIE_NAME_PATTERN.test(c.name));
  if (parts.length === 0) return null;
  parts.sort((a, b) => chunkOrder(a.name) - chunkOrder(b.name));

  let raw = parts.map((p) => p.value).join('');
  try {
    if (raw.startsWith(BASE64_PREFIX)) raw = decodeBase64Url(raw.slice(BASE64_PREFIX.length));
    const session = JSON.parse(raw) as { access_token?: unknown };
    return typeof session?.access_token === 'string' && session.access_token.length > 0 ? session.access_token : null;
  } catch {
    return null;
  }
}

let readOnlyClient: SupabaseClient | null = null;

/** Client chỉ dùng publishable key, không lưu, không tự làm mới. Quyền tối thiểu. */
function getReadOnlyClient(): SupabaseClient | null {
  if (readOnlyClient) return readOnlyClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  readOnlyClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return readOnlyClient;
}

/**
 * Xác thực người dùng từ cookie mà KHÔNG làm mới token.
 * Access token hết hạn thì trả null; trình duyệt sẽ tự làm mới và yêu cầu sau sẽ thành công.
 */
export async function getUserWithoutRefresh(cookies: CookieLike[]): Promise<User | null> {
  const token = readAccessToken(cookies);
  if (!token) return null;
  const client = getReadOnlyClient();
  if (!client) return null;
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

/**
 * Yêu cầu có phải là điều hướng trang thật (người dùng mở trang) hay không.
 * Prefetch, RSC và fetch ngầm của Next.js không phải điều hướng trang, nên không được làm mới token.
 */
export function isDocumentNavigation(headers: Headers): boolean {
  const purpose = `${headers.get('sec-purpose') ?? ''} ${headers.get('purpose') ?? ''}`.toLowerCase();
  if (purpose.includes('prefetch')) return false;
  if (headers.get('next-router-prefetch') || headers.get('rsc')) return false;
  const dest = headers.get('sec-fetch-dest');
  if (dest) return dest === 'document';
  return headers.get('accept')?.includes('text/html') ?? false;
}
