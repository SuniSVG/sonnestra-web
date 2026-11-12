import { getSupabaseAdmin } from '../supabase/server';
import { FREE_VIDEO } from '../../config/free-video';
import { vietnamDayStart } from '../free-video/day';

export interface FreeVideoQuota {
  used: number;
  limit: number;
  remaining: number;
}

export function toQuota(used: number): FreeVideoQuota {
  const limit = FREE_VIDEO.userDailyLimit;
  return { used, limit, remaining: Math.max(0, limit - used) };
}

export async function getFreeVideoUsedToday(userId: string): Promise<number> {
  const { count, error } = await getSupabaseAdmin()
    .from('free_video_usage')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', vietnamDayStart());

  if (error) throw new Error(`DATABASE_ERROR: ${error.message}`);
  return count ?? 0;
}

export type ClaimStatus = 'ok' | 'user_limit';

export async function claimFreeVideoSlot(userId: string): Promise<{ status: ClaimStatus; used: number }> {
  const { data, error } = await getSupabaseAdmin().rpc('claim_free_video_slot', {
    p_user_id: userId,
    p_day_start: vietnamDayStart(),
    p_user_limit: FREE_VIDEO.userDailyLimit,
  });

  if (error) throw new Error(`DATABASE_ERROR: ${error.message}`);
  return data as { status: ClaimStatus; used: number };
}
