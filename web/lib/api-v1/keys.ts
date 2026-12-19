import { getSupabaseAdmin } from '../supabase/server';
import { generateApiKey, hashApiKey, keyDisplayPrefix } from './key-format';

/** Số khóa đang dùng tối đa cho mỗi tài khoản. */
export const MAX_ACTIVE_KEYS_PER_USER = 10;

export interface ApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  created_at: string;
  last_used_at: string | null;
}

export class ApiKeyLimitError extends Error {
  constructor() {
    super('KEY_LIMIT_REACHED');
  }
}

/** Tạo khóa mới. Khóa gốc chỉ được trả về ở đây, không lưu và không đọc lại được. */
export async function createApiKey(userId: string, name: string): Promise<{ key: string; row: ApiKeyRow }> {
  const supabase = getSupabaseAdmin();

  const { count, error: countErr } = await supabase
    .from('api_keys')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .is('revoked_at', null);
  if (countErr) throw countErr;
  if ((count ?? 0) >= MAX_ACTIVE_KEYS_PER_USER) throw new ApiKeyLimitError();

  const key = generateApiKey();
  const { data, error } = await supabase
    .from('api_keys')
    .insert({
      user_id: userId,
      name,
      key_prefix: keyDisplayPrefix(key),
      key_hash: hashApiKey(key),
    })
    .select('id, name, key_prefix, created_at, last_used_at')
    .single();
  if (error || !data) throw error ?? new Error('CREATE_KEY_FAILED');

  return { key, row: data as ApiKeyRow };
}

export async function listApiKeys(userId: string): Promise<ApiKeyRow[]> {
  const { data, error } = await getSupabaseAdmin()
    .from('api_keys')
    .select('id, name, key_prefix, created_at, last_used_at')
    .eq('user_id', userId)
    .is('revoked_at', null)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ApiKeyRow[];
}

/** Thu hồi khóa của chính người dùng. Trả về false nếu khóa không tồn tại hoặc không phải của họ. */
export async function revokeApiKey(userId: string, keyId: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from('api_keys')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', keyId)
    .eq('user_id', userId)
    .is('revoked_at', null)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}
