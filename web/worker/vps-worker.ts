/**
 * Worker Artes chạy trên VPS (thay cho Netlify background function).
 *
 * Web gọi:  POST <ARTES_WORKER_URL>   header x-artes-secret, body { "assistantId": "<uuid>" }
 * Worker trả 202 NGAY rồi xử lý nền bằng runJob. Tiến trình sống lâu nên không bị
 * cắt giới hạn thời gian như function, và Gradio có đủ thời gian trả lời.
 *
 * Biến môi trường (cùng tên như trên Netlify):
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY
 *   ARTES_GRADIO_URL, ARTES_GRADIO_API_NAME, ARTES_GRADIO_HISTORY, ARTES_GRADIO_AUTH, ARTES_TIMEOUT_MS
 *   ARTES_WORKER_SECRET   (giống hệt bên web, ≥ 32 ký tự)
 *   ARTES_TRAIN_URL, ARTES_TRAIN_SECRET, ARTES_TRAIN_ENABLED (tùy chọn)
 *   PORT                  (mặc định 8787, đặt sau reverse proxy HTTPS)
 *
 * Chạy: npx tsx worker/vps-worker.ts
 */
import http from 'node:http';
import { runJob } from '../lib/artes-chat/job.ts';
import { secretMatches } from '../lib/artes-chat/secret.ts';

const PORT = Number(process.env.PORT || 8787);
const PATH = '/';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY = 4_096;

function reply(res: http.ServerResponse, status: number, body = '') {
  res.writeHead(status, { 'Content-Type': 'text/plain' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'POST' || req.url !== PATH) return reply(res, 404);

  const provided = req.headers['x-artes-secret'];
  if (!secretMatches(typeof provided === 'string' ? provided : undefined, process.env.ARTES_WORKER_SECRET)) {
    console.warn('[artes/vps] secret mismatch or missing');
    return reply(res, 401);
  }

  let size = 0;
  const chunks: Buffer[] = [];
  req.on('data', (c: Buffer) => {
    size += c.length;
    if (size > MAX_BODY) req.destroy();
    else chunks.push(c);
  });
  req.on('end', () => {
    let assistantId = '';
    try {
      assistantId = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}').assistantId ?? '';
    } catch {
      return reply(res, 400);
    }
    if (!UUID.test(assistantId)) return reply(res, 400);

    // Trả 202 trước, xử lý nền. Lỗi đã được runJob ghi vào database.
    reply(res, 202);
    runJob(assistantId).catch((err) => console.error('[artes/vps] runJob', err instanceof Error ? err.message : err));
  });
});

server.listen(PORT, () => {
  console.log(`[artes/vps] worker listening on :${PORT}${PATH}`);
});
