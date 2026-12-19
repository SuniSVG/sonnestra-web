import { getSupabaseAdmin } from '../supabase/server';
import { vietnamDayStart } from '../free-video/day';

export type GuestFeature = 'video' | 'image';

/** Số lượt khách đã dùng trong ngày theo thiết bị. */
export async function getGuestUsedToday(feature: GuestFeature, deviceKey: string): Promise<number> {
  const { count, error } = await getSupabaseAdmin()
    .from('free_anon_usage')
    .select('id', { count: 'exact', head: true })
    .eq('feature', feature)
    .eq('anon_key', deviceKey)
    .gte('created_at', vietnamDayStart());
  if (error) throw new Error(`DATABASE_ERROR: ${error.message}`);
  return count ?? 0;
}

export type GuestClaimStatus = 'ok' | 'device_limit' | 'ip_limit';

/** Kiểm tra hạn mức thiết bị và IP rồi ghi nhận lượt, trong một giao dịch ở cơ sở dữ liệu. */
export async function claimGuestSlot(
  feature: GuestFeature,
  deviceKey: string,
  ipKey: string,
  deviceLimit: number,
  ipLimit: number
): Promise<{ status: GuestClaimStatus; used: number }> {
  const { data, error } = await getSupabaseAdmin().rpc('claim_free_anon_slot', {
    p_feature: feature,
    p_device_key: deviceKey,
    p_ip_key: ipKey,
    p_day_start: vietnamDayStart(),
    p_device_limit: deviceLimit,
    p_ip_limit: ipLimit,
  });
  if (error) throw new Error(`DATABASE_ERROR: ${error.message}`);
  return data as { status: GuestClaimStatus; used: number };
}
