import { getSupabaseAdmin } from '@/lib/supabase/server';
import { CHAT_DEFAULTS, normalizeSettings, type ChatSettings } from './settings-core';

const COLUMNS = 'system_prompt, temperature, top_p, thinking';

/** Đọc cấu hình của người dùng. Lỗi DB thì dùng mặc định, không làm hỏng lượt chat. */
export async function loadChatSettings(userId: string): Promise<ChatSettings> {
  const { data, error } = await getSupabaseAdmin()
    .from('chat_settings')
    .select(COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    console.error('[chat] loadChatSettings:', error.message);
    return { ...CHAT_DEFAULTS };
  }
  return normalizeSettings(data as Record<string, unknown> | null);
}

/** Ghi toàn bộ cấu hình đã gộp (upsert theo user_id). */
export async function saveChatSettings(userId: string, next: ChatSettings): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from('chat_settings')
    .upsert(
      { user_id: userId, ...next, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    );
  if (error) throw new Error(error.message);
}
