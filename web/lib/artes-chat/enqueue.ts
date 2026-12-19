import { ARTES_CHAT } from '@/config/artes-chat';
import { runJob } from './job';
import { classifyEnqueueStatus, type EnqueueResult } from './diagnose';

/**
 * Đưa một tin trợ lý vào hàng xử lý.
 *  - Production: gọi background function (có khóa bí mật). Trả về ngay, function chạy tối đa 15 phút.
 *  - Không cấu hình ARTES_WORKER_URL (dev): chạy trong cùng tiến trình, không chờ.
 * Trả về 'queued', 'not_configured' (thiếu hoặc sai khóa bí mật) hoặc 'failed' (worker không tới được).
 */
export async function enqueueJob(assistantId: string): Promise<EnqueueResult> {
  // Chế độ quét: tin đã nằm trong Supabase ở trạng thái pending, worker trên VPS sẽ tự lấy.
  if (ARTES_CHAT.workerPoll) return 'queued';
  if (!ARTES_CHAT.workerUrl) {
    void runJob(assistantId);
    return 'queued';
  }
  if (!ARTES_CHAT.workerSecret) {
    console.warn('[artes/enqueue] ARTES_WORKER_SECRET is empty');
    return 'not_configured';
  }
  try {
    const res = await fetch(ARTES_CHAT.workerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-artes-secret': ARTES_CHAT.workerSecret },
      body: JSON.stringify({ assistantId }),
      signal: AbortSignal.timeout(8_000),
    });
    const result = classifyEnqueueStatus(res.status);
    if (result !== 'queued') console.warn('[artes/enqueue] worker responded', res.status);
    return result;
  } catch (err) {
    console.warn('[artes/enqueue] fetch failed', err instanceof Error ? err.name : 'unknown');
    return 'failed';
  }
}
