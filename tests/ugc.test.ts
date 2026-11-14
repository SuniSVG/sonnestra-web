import { check } from './assert';
import { createUgcQueue, type UgcJob, type UgcRunResult } from '../lib/ugc/queue';
import { getUgcVpsConfig, checkUgcVps, submitUgcJob, ugcJobRequestSchema } from '../lib/ugc/vps';
import { verifyN8nSignature, N8N_SIGNATURE_HEADER, N8N_TIMESTAMP_HEADER } from '../lib/n8n';
import { UGC_PROMPTS, UGC_STYLE_SUFFIX, UGC_DURATIONS, buildUgcPrompt, UGC_SCENES } from '../config/ugc';

const SECRET = 'ugc_test_secret_0123456789_abcdefghij';

/** Hàng đợi có thể điều khiển: hẹn giờ và việc chạy đều do test quyết định */
function harness(limit = 10, timeoutMs = 1000) {
  const runs: UgcJob[] = [];
  const resolvers: Array<(r: UgcRunResult) => void> = [];
  const timers = new Map<number, () => void>();
  let tid = 0;
  const q = createUgcQueue({
    limit,
    timeoutMs,
    run: (job) => {
      runs.push(job);
      return new Promise<UgcRunResult>((res) => resolvers.push(res));
    },
    setTimer: (fn) => { const id = ++tid; timers.set(id, fn); return id; },
    clearTimer: (id) => { timers.delete(input(id)); },
  });
  const input = (id: unknown) => id as number;
  const fireTimers = () => { for (const [id, fn] of [...timers]) { timers.delete(id); fn(); } };
  const settle = async (r: UgcRunResult) => { resolvers.shift()?.(r); await flush(); };
  return { q, runs, settle, fireTimers, timers };
}
const flush = () => new Promise((r) => setTimeout(r, 0));
const job = (id: string, dur = 15) => ({ promptId: id, title: `Việc ${id}`, prompt: `Mô tả đủ dài cho việc ${id}`, durationSec: dur });

export async function runUgcTests() {
  console.log('\n--- 8. Testing AI UGC (prompts, queue, VPS) ---');

  // Dữ liệu prompt
  check(UGC_PROMPTS.length === 56, 'Thư viện phải có đúng 56 prompt');
  check(new Set(UGC_PROMPTS.map((p) => p.id)).size === 56, 'Mã prompt phải duy nhất');
  check(UGC_PROMPTS.every((p) => (UGC_DURATIONS as readonly number[]).includes(p.durationSec)), 'Thời lượng prompt phải thuộc danh sách cho phép');
  check(UGC_PROMPTS.every((p) => buildUgcPrompt(p).endsWith(UGC_STYLE_SUFFIX)), 'Prompt đầy đủ phải kết thúc bằng phong cách chung');
  check(UGC_SCENES.reduce((s, c) => s + c.seconds, 0) > 0, 'Tổng thời lượng cảnh phải dương');
  console.log('✓ 56 prompt, mã duy nhất, thời lượng hợp lệ');

  // Hàng đợi: tuần tự, một việc mỗi lúc
  {
    const h = harness();
    h.q.enqueue(job('a'));
    h.q.enqueue(job('b'));
    await flush(); // việc được chạy trong microtask, chờ một nhịp rồi mới kiểm tra
    check(h.runs.length === 1, 'Chỉ một việc chạy mỗi lúc');
    check(h.runs[0].promptId === 'a', 'Việc vào trước chạy trước (FIFO)');
    await h.settle({ ok: true });
    check(h.runs.map((r) => r.promptId).join() === 'a,b', 'Việc kế tiếp chỉ chạy sau khi việc trước xong');
    await h.settle({ ok: true });
    check(h.q.snapshot().every((j) => j.status === 'sent'), 'Mọi việc thành công phải ở trạng thái sent');
    check(!h.q.isBusy(), 'Hết việc thì không còn bận');
  }
  console.log('✓ Hàng đợi chạy tuần tự, đúng thứ tự');

  // Đầy thì bỏ việc cũ nhất đang chờ, không bỏ việc đang chạy
  {
    const h = harness(2);
    h.q.enqueue(job('run'));           // đang chạy
    h.q.enqueue(job('w1'));
    h.q.enqueue(job('w2'));
    h.q.enqueue(job('w3'));            // đầy: bỏ w1
    const byId = Object.fromEntries(h.q.snapshot().map((j) => [j.promptId, j.status]));
    check(byId.run === 'running', 'Việc đang chạy không bị bỏ');
    check(byId.w1 === 'dropped', 'Việc chờ cũ nhất bị bỏ khi đầy');
    check(byId.w2 === 'queued' && byId.w3 === 'queued', 'Các việc còn lại vẫn chờ');
  }
  console.log('✓ Hàng đợi đầy: bỏ việc cũ nhất đang chờ');

  // Hết giờ: đánh dấu lỗi và chạy tiếp, hàng đợi không bị kẹt
  {
    const h = harness(10, 500);
    h.q.enqueue(job('slow'));
    h.q.enqueue(job('next'));
    h.fireTimers();
    await flush();
    const s = h.q.snapshot();
    check(s[0].status === 'failed' && s[0].error === 'TIMEOUT', 'Việc treo quá giờ phải báo TIMEOUT');
    check(s[1].status === 'running', 'Sau khi hết giờ, việc kế tiếp phải chạy');
  }
  console.log('✓ Hết giờ không làm kẹt hàng đợi');

  // Hủy việc đang chờ và xoá việc chờ
  {
    const h = harness();
    h.q.enqueue(job('x'));
    const idW1 = h.q.enqueue(job('y'))!;
    const idW2 = h.q.enqueue(job('z'))!;
    check(h.q.cancel(idW1) === true, 'Hủy được việc đang chờ');
    check(h.q.cancel(idW1) === false, 'Hủy lần hai không có tác dụng');
    check(h.q.clearWaiting() === 1, 'Xoá việc chờ còn lại đúng số lượng');
    check(h.q.snapshot().find((j) => j.id === idW2)?.status === 'cancelled', 'Việc bị xoá phải ở trạng thái cancelled');
  }
  console.log('✓ Hủy và xoá việc đang chờ');

  // Lỗi khi chạy được ghi lại, không làm sập hàng đợi
  {
    const q = createUgcQueue({
      limit: 5,
      timeoutMs: 1000,
      run: async () => { throw new TypeError('boom'); },
    });
    q.enqueue(job('err'));
    await flush(); await flush();
    check(q.snapshot()[0].status === 'failed', 'Ngoại lệ khi chạy phải đánh dấu failed');
  }
  console.log('✓ Ngoại lệ khi gửi được xử lý');

  // Cấu hình VPS: khóa ngắn hoặc http từ xa đều bị từ chối
  check(getUgcVpsConfig({}) === null, 'Thiếu cấu hình thì không có VPS');
  check(getUgcVpsConfig({ UGC_VPS_URL: 'https://ugc.example.com', UGC_VPS_SECRET: 'quá-ngắn' }) === null, 'Khóa dưới 32 ký tự bị từ chối');
  check(getUgcVpsConfig({ UGC_VPS_URL: 'http://ugc.example.com', UGC_VPS_SECRET: SECRET }) === null, 'http từ xa không được dùng để gửi khóa');
  check(getUgcVpsConfig({ UGC_VPS_URL: 'http://localhost:8080', UGC_VPS_SECRET: SECRET })?.url === 'http://localhost:8080', 'localhost http được phép khi phát triển');
  check(getUgcVpsConfig({ UGC_VPS_URL: 'https://ugc.example.com/', UGC_VPS_SECRET: SECRET })?.url === 'https://ugc.example.com', 'Bỏ dấu / cuối URL');
  console.log('✓ Cấu hình VPS được kiểm tra đúng');

  // Validate payload
  check(ugcJobRequestSchema.safeParse({ videoId: '6f1d3c0e-1111-4aaa-9bbb-222233334444', promptId: 'ugc-01', title: 'T', prompt: 'mô tả đủ dài để gửi', durationSec: 7 }).success === false, 'Thời lượng ngoài danh sách bị từ chối');
  check(ugcJobRequestSchema.safeParse({ videoId: '6f1d3c0e-1111-4aaa-9bbb-222233334444', promptId: 'ugc-01', title: 'T', prompt: 'mô tả đủ dài để gửi', durationSec: 15 }).success === true, 'Payload hợp lệ được chấp nhận');
  console.log('✓ Payload gửi VPS được kiểm tra');

  // Chữ ký: VPS xác thực được bằng cùng cơ chế với n8n; sai khóa thì không khớp
  {
    const cfg = { url: 'https://ugc.example.com', secret: SECRET };
    const seen: Record<string, string>[] = [];
    const fakeFetch = async (url: string, init: RequestInit) => {
      const h = init.headers as Record<string, string>;
      seen.push({ url, body: String(init.body ?? ''), ...h });
      if (url.endsWith('/health')) return new Response(JSON.stringify({ worker: 'w1' }), { status: 200 });
      return new Response(JSON.stringify({ id: 'remote-1' }), { status: 202 });
    };
    const now = 1_700_000_000;
    const health = await checkUgcVps(cfg, fakeFetch as never, now);
    check(health.ok === true, 'Health thành công khi VPS trả 200');
    const sub = await submitUgcJob(cfg, { videoId: '6f1d3c0e-1111-4aaa-9bbb-222233334444', promptId: 'ugc-01', title: 'T', prompt: 'mô tả đủ dài để gửi', durationSec: 15 }, fakeFetch as never, now);
    check(sub.ok === true && sub.remoteId === 'remote-1', 'Gửi việc thành công khi VPS trả 202');
    const post = seen[seen.length - 1];
    check(verifyN8nSignature(post.body, post[N8N_TIMESTAMP_HEADER], post[N8N_SIGNATURE_HEADER], SECRET, now), 'Chữ ký gửi VPS phải đúng với khóa chung');
    check(!verifyN8nSignature(post.body, post[N8N_TIMESTAMP_HEADER], post[N8N_SIGNATURE_HEADER], 'khoa_sai_0123456789_abcdefghijklmn', now), 'Khóa sai không được khớp chữ ký');
  }
  {
    const cfg = { url: 'https://ugc.example.com', secret: SECRET };
    const unauthorized = async () => new Response('no', { status: 401 });
    const r = await submitUgcJob(cfg, { videoId: '6f1d3c0e-1111-4aaa-9bbb-222233334444', promptId: 'ugc-01', title: 'T', prompt: 'mô tả đủ dài để gửi', durationSec: 15 }, unauthorized as never, 1);
    check(!r.ok && r.error === 'VPS_BAD_SECRET', 'VPS trả 401 phải báo VPS_BAD_SECRET');
    const busy = async () => new Response('busy', { status: 429 });
    const r2 = await submitUgcJob(cfg, { videoId: '6f1d3c0e-1111-4aaa-9bbb-222233334444', promptId: 'ugc-01', title: 'T', prompt: 'mô tả đủ dài để gửi', durationSec: 15 }, busy as never, 1);
    check(!r2.ok && r2.error === 'VPS_BUSY', 'VPS trả 429 phải báo VPS_BUSY');
    const down = async () => { throw new TypeError('network down'); };
    const r3 = await checkUgcVps(cfg, down as never, 1);
    check(!r3.ok && r3.error === 'VPS_UNREACHABLE', 'Lỗi mạng phải báo VPS_UNREACHABLE');
  }
  console.log('✓ Ký HMAC, và xử lý 401, 429, lỗi mạng');
}
