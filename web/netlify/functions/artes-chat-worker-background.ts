/**
 * Background function (tên có hậu tố -background: Netlify trả 202 ngay và chạy tối đa 15 phút).
 * Nhận { assistantId } từ web, xử lý bằng runJob, ghi kết quả vào Supabase.
 * Web không cần giữ kết nối; trình duyệt đọc kết quả từ database.
 */
import { runJob } from '../../lib/artes-chat/job';
import { secretMatches } from '../../lib/artes-chat/secret';

interface Event {
  headers: Record<string, string | undefined>;
  body: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const handler = async (event: Event) => {
  console.log('[artes/worker] invoked');
  const provided = event.headers['x-artes-secret'] ?? event.headers['X-Artes-Secret'];
  if (!secretMatches(provided, process.env.ARTES_WORKER_SECRET)) {
    console.warn('[artes/worker] secret mismatch or missing');
    return { statusCode: 401, body: '' };
  }

  let assistantId = '';
  try {
    assistantId = JSON.parse(event.body || '{}').assistantId ?? '';
  } catch {
    return { statusCode: 400, body: '' };
  }
  if (!UUID.test(assistantId)) return { statusCode: 400, body: '' };

  await runJob(assistantId);
  return { statusCode: 200, body: '' };
};
