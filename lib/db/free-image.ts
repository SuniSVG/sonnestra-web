import { getSupabaseAdmin } from '../supabase/server';
import { FREE_IMAGE } from '../../config/free-image';
import { vietnamDayStart } from '../free-video/day';

export interface FreeImageQuota {
  used: number;
  limit: number;
  remaining: number;
}

export function toImageQuota(used: number): FreeImageQuota {
  const limit = FREE_IMAGE.userDailyLimit;
  return { used, limit, remaining: Math.max(0, limit - used) };
}

export async function getFreeImageUsedToday(userId: string): Promise<number> {
  const { count, error } = await getSupabaseAdmin()
    .from('free_image_usage')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', vietnamDayStart());

  if (error) throw new Error(`DATABASE_ERROR: ${error.message}`);
  return count ?? 0;
}

export type ImageClaimStatus = 'ok' | 'user_limit';

export async function claimFreeImageSlot(userId: string): Promise<{ status: ImageClaimStatus; used: number }> {
  const { data, error } = await getSupabaseAdmin().rpc('claim_free_image_slot', {
    p_user_id: userId,
    p_day_start: vietnamDayStart(),
    p_user_limit: FREE_IMAGE.userDailyLimit,
  });

  if (error) throw new Error(`DATABASE_ERROR: ${error.message}`);
  return data as { status: ImageClaimStatus; used: number };
}
