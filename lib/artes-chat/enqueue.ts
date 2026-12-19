import { ARTES_CHAT } from '@/config/artes-chat';
import { runJob } from './job';

/**
 * Đưa một tin trợ lý vào hàng xử lý.
 *  - Production: gọi background function (có khóa bí mật). Trả về ngay, function chạy tối đa 15 phút.
 *  - Không cấu hình ARTES_WORKER_URL (dev): chạy trong cùng tiến trình, không chờ.
 * Trả false nếu không đưa vào hàng được.
 */
export async function enqueueJob(assistantId: string): Promise<boolean> {
  if (!ARTES_CHAT.workerUrl) {
    void runJob(assistantId);
    return true;
  }
  if (!ARTES_CHAT.workerSecret) {
    console.warn('[artes/enqueue] ARTES_WORKER_SECRET is empty');
    return false;
  }
  try {
    const res = await fetch(ARTES_CHAT.workerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-artes-secret': ARTES_CHAT.workerSecret },
      body: JSON.stringify({ assistantId }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) console.warn('[artes/enqueue] worker responded', res.status);
    return res.ok;
  } catch (err) {
    console.warn('[artes/enqueue] fetch failed', err instanceof Error ? err.name : 'unknown');
    return false;
  }
}
