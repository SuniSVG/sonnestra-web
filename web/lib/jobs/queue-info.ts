import { getSupabaseAdmin } from '@/lib/supabase/server';
import { aheadInLane, laneLimit, laneOf } from './lane';

export interface QueueInfo {
  /** Số job đứng trước trong cùng làn (hoặc trong toàn hàng đợi nếu không có làn). */
  ahead: number;
  /** Làn của job, null nếu job không thuộc làn riêng. */
  lane: string | null;
}

/** Vị trí chờ của một job đang queued. Trả về null với job không queued. */
export async function queueInfoFor(job: { status: string; kind?: string | null; created_at: string }): Promise<QueueInfo | null> {
  if (job.status !== 'queued') return null;
  const supabase = getSupabaseAdmin();
  const lane = laneOf(job.kind);

  let queuedQuery = supabase
    .from('jobs')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'queued')
    .lt('created_at', job.created_at);
  if (lane) queuedQuery = queuedQuery.eq('kind', job.kind as string);
  const { count: queuedAhead } = await queuedQuery;

  if (!lane) return { ahead: queuedAhead ?? 0, lane: null };

  const { count: runningInLane } = await supabase
    .from('jobs')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'running')
    .eq('kind', job.kind as string);

  return {
    ahead: aheadInLane({
      runningInLane: runningInLane ?? 0,
      queuedAhead: queuedAhead ?? 0,
      limit: laneLimit(lane),
    }),
    lane,
  };
}
