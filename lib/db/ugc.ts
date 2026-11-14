import { getSupabaseAdmin } from '../supabase/server';

/**
 * Truy cập dữ liệu AI UGC. Mọi thay đổi token đi qua RPC trong migration 026 (có khóa dòng và sổ cái),
 * không tự cộng trừ trong code ứng dụng.
 */

export type UgcVideoStatus = 'charged' | 'dispatched' | 'ready' | 'failed' | 'refunded';

export interface UgcRunRow {
  id: string;
  user_id: string;
  is_demo: boolean;
  start_fee: number;
  status: 'open' | 'closed';
  created_at: string;
}

export interface UgcVideoRow {
  id: string;
  run_id: string;
  user_id: string;
  prompt_id: string;
  title: string;
  prompt: string;
  duration_sec: number;
  credit_cost: number;
  status: UgcVideoStatus;
  is_demo: boolean;
  demo_src: string | null;
  output_key: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}

/** Mã lỗi nghiệp vụ. Route dùng để chọn HTTP status. */
export class UgcDbError extends Error {
  constructor(public code: 'INSUFFICIENT_CREDITS' | 'RUN_NOT_FOUND' | 'RUN_CLOSED' | 'VIDEO_NOT_FOUND' | 'DATABASE_ERROR' | 'USER_NOT_FOUND' | 'VIDEO_NOT_REFUNDABLE', message?: string) {
    super(message ?? code);
  }
}

function mapRpcError(message: string): UgcDbError {
  for (const code of ['INSUFFICIENT_CREDITS', 'RUN_NOT_FOUND', 'RUN_CLOSED', 'VIDEO_NOT_FOUND', 'USER_NOT_FOUND', 'VIDEO_NOT_REFUNDABLE'] as const) {
    if (message.includes(code)) return new UgcDbError(code, message);
  }
  return new UgcDbError('DATABASE_ERROR', message);
}

/** Mở lượt chạy và trừ phí mở lượt. fee = 0 tạo lượt demo (không trừ). */
export async function startUgcRun(userId: string, fee: number): Promise<{ runId: string; newBalance: number }> {
  const { data, error } = await getSupabaseAdmin().rpc('ugc_start_run', { p_user_id: userId, p_fee: fee });
  if (error) throw mapRpcError(error.message);
  return { runId: data.run_id as string, newBalance: data.new_balance as number };
}

/** Bắt đầu một video trong lượt: trừ token rồi ghi video ở trạng thái charged. */
export async function chargeUgcVideo(args: {
  userId: string;
  runId: string;
  promptId: string;
  title: string;
  prompt: string;
  durationSec: number;
  cost: number;
}): Promise<{ videoId: string; newBalance: number; cost: number }> {
  const { data, error } = await getSupabaseAdmin().rpc('ugc_charge_video', {
    p_user_id: args.userId,
    p_run_id: args.runId,
    p_prompt_id: args.promptId,
    p_title: args.title,
    p_prompt: args.prompt,
    p_duration: args.durationSec,
    p_cost: args.cost,
  });
  if (error) throw mapRpcError(error.message);
  return { videoId: data.video_id as string, newBalance: data.new_balance as number, cost: data.cost as number };
}

/** Hoàn token cho video (chỉ một lần). Trả về số token đã hoàn. */
export async function refundUgcVideo(videoId: string, reason: string): Promise<number> {
  const { data, error } = await getSupabaseAdmin().rpc('ugc_refund_video', { p_video_id: videoId, p_reason: reason });
  if (error) throw mapRpcError(error.message);
  return Number(data?.refunded ?? 0);
}

export async function getUgcRun(userId: string, runId: string): Promise<{ run: UgcRunRow; videos: UgcVideoRow[] } | null> {
  const supabase = getSupabaseAdmin();
  const { data: run } = await supabase
    .from('ugc_runs')
    .select('*')
    .eq('id', runId)
    .eq('user_id', userId)
    .maybeSingle();
  if (!run) return null;
  const { data: videos } = await supabase
    .from('ugc_videos')
    .select('*')
    .eq('run_id', runId)
    .order('created_at', { ascending: true });
  return { run: run as UgcRunRow, videos: (videos ?? []) as UgcVideoRow[] };
}

export async function listRecentUgcVideos(userId: string, limit = 60): Promise<UgcVideoRow[]> {
  const { data } = await getSupabaseAdmin()
    .from('ugc_videos')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data ?? []) as UgcVideoRow[];
}

export async function getUgcVideoById(videoId: string): Promise<UgcVideoRow | null> {
  const { data } = await getSupabaseAdmin().from('ugc_videos').select('*').eq('id', videoId).maybeSingle();
  return (data as UgcVideoRow | null) ?? null;
}

export async function markUgcVideoDispatched(videoId: string): Promise<void> {
  await getSupabaseAdmin()
    .from('ugc_videos')
    .update({ status: 'dispatched', updated_at: new Date().toISOString() })
    .eq('id', videoId)
    .eq('status', 'charged');
}

/** Callback từ VPS: video đã xong (ready) hoặc lỗi. Lỗi thì hoàn token ở cùng bước. */
export async function markUgcVideoReady(videoId: string, outputKey: string): Promise<void> {
  await getSupabaseAdmin()
    .from('ugc_videos')
    .update({ status: 'ready', output_key: outputKey, error: null, updated_at: new Date().toISOString() })
    .eq('id', videoId)
    .in('status', ['charged', 'dispatched']);
}

export async function markUgcVideoDemoReady(videoId: string, demoSrc: string): Promise<void> {
  await getSupabaseAdmin()
    .from('ugc_videos')
    .update({ status: 'ready', demo_src: demoSrc, updated_at: new Date().toISOString() })
    .eq('id', videoId);
}
