import { getSupabaseAdmin } from '../supabase/server';
import type { VideoJob } from '../types';

export const JOB_LIST_MAX = 100;
export const JOB_LIST_DEFAULT = 20;

/** Danh sách job của một người dùng, mới nhất trước. Giới hạn cứng để tránh trả quá nhiều dữ liệu. */
export async function listJobsForApi(
  userId: string,
  opts: { limit: number; status?: string }
): Promise<VideoJob[]> {
  let q = getSupabaseAdmin()
    .from('jobs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(opts.limit);
  if (opts.status) q = q.eq('status', opts.status);

  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as VideoJob[];
}
