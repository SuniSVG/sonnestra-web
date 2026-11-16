// Máy chủ giả đúng hợp đồng /api/v1 cho test PowerShell. Chạy: MOCK_KEY=snk_... npx tsx tests/powershell/mock-api-v1.ts
import http from 'node:http';
import { readApiKey, generateApiKey } from '../../lib/api-v1/key-format';

const GOOD = process.env.MOCK_KEY || generateApiKey();
const PORT = Number(process.env.MOCK_PORT || 4010);
const jobs = new Map<string, any>();
let throttled = false;
const log: string[] = [];

const send = (res: http.ServerResponse, status: number, body: unknown, extra: Record<string, string> = {}) => {
  // Giống NextResponse.json: Content-Type KHÔNG có charset
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra });
  res.end(JSON.stringify(body));
};
const err = (res: http.ServerResponse, status: number, code: string, message: string, extra: Record<string, string> = {}) => send(res, status, { error: { code, message } }, extra);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const p = url.pathname;
  log.push(`${req.method} ${p}${req.headers.authorization ? ' [auth]' : ''}`);

  if (p === '/media/signed.png') {
    // máy chủ media: KHÔNG được nhận khóa
    if (req.headers.authorization || req.headers['x-api-key']) { res.writeHead(400); return res.end('LEAK'); }
    res.writeHead(200, { 'Content-Type': 'image/png' });
    return res.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));
  }
  if (p === '/__log') { res.writeHead(200); return res.end(log.join('\n')); }
  if (p === '/api/v1/health') return send(res, 200, { data: { ok: true, service: 'sonnestra', api: 'v1', time: new Date().toISOString() } });
  if (p === '/api/v1') return send(res, 200, { data: { service: 'sonnestra', api: 'v1' } });

  const read = readApiKey({ get: (n: string) => (req.headers[n.toLowerCase()] as string) ?? null });
  if (!read.ok) return err(res, 401, 'UNAUTHORIZED', read.reason === 'missing' ? 'Missing API key.' : `The API key is malformed (received ${read.length}).`, { 'WWW-Authenticate': 'Bearer realm="sonnestra"' });
  if (read.key !== GOOD) return err(res, 401, 'UNAUTHORIZED', 'The API key is invalid or has been revoked.');

  if (p === '/api/v1/me') {
    if (url.searchParams.get('throttle') === '1' && !throttled) { throttled = true; return err(res, 429, 'RATE_LIMIT_EXCEEDED', 'Too many requests.', { 'Retry-After': '1' }); }
    return send(res, 200, { data: { user_id: 'u1', credit_balance: 321, max_concurrent: 2 } });
  }
  if (p === '/api/v1/tokens') return send(res, 200, { data: { total: 321 } });
  if (p === '/api/v1/uploads/reference' && req.method === 'POST') {
    const chunks: Buffer[] = []; for await (const c of req) chunks.push(c as Buffer);
    const b = Buffer.concat(chunks);
    if (b.length === 0) return err(res, 400, 'INVALID_INPUT', 'No image data received.');
    if (b.length > 4 * 1024 * 1024) return err(res, 413, 'TOO_LARGE', 'Image exceeds 4 MB.');
    const png = b[0] === 0x89 && b[1] === 0x50, jpg = b[0] === 0xff && b[1] === 0xd8, webp = b.slice(0, 4).toString() === 'RIFF';
    if (!png && !jpg && !webp) return err(res, 400, 'INVALID_INPUT', 'The file is not a valid PNG, JPEG or WebP image.');
    return send(res, 201, { data: { path: `u1/${Math.random().toString(16).slice(2)}.${png ? 'png' : jpg ? 'jpg' : 'webp'}`, mime: png ? 'image/png' : 'image/jpeg', size: b.length } });
  }
  if (p === '/api/v1/jobs' && req.method === 'POST') {
    const chunks: Buffer[] = []; for await (const c of req) chunks.push(c as Buffer);
    let body: any; try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return err(res, 400, 'INVALID_INPUT', 'Invalid JSON.'); }
    if (typeof body.prompt !== 'string' || body.prompt.length < 10 || body.prompt.length > 1000) return err(res, 400, 'INVALID_INPUT', 'prompt must be 10 to 1000 characters.');
    if ((body.referenceImages || []).length > 3) return err(res, 400, 'INVALID_INPUT', 'Max 3 reference images.');
    const id = 'job-' + (jobs.size + 1);
    jobs.set(id, { id, kind: body.kind || 'video', status: 'queued', prompt: body.prompt, credit_cost: 5, provider: null, attempts: 0, error: null, created_at: new Date().toISOString(), started_at: null, finished_at: null, has_file: false, result_text: null, _polls: 0, _body: body });
    return send(res, 201, { data: { job: pub(jobs.get(id)), credit_cost: 5, credit_balance: 316 } });
  }
  if (p === '/api/v1/jobs' && req.method === 'GET') return send(res, 200, { data: { jobs: [...jobs.values()].map(pub), limit: Number(url.searchParams.get('limit') || 20) } });
  const m = /^\/api\/v1\/jobs\/([^/]+)(\/download|\/cancel)?$/.exec(p);
  if (m) {
    const j = jobs.get(m[1]); if (!j) return err(res, 404, 'NOT_FOUND', 'Job not found.');
    if (m[2] === '/download') {
      if (j.status !== 'done') return err(res, 409, 'NOT_READY', 'File is not ready yet.');
      res.writeHead(302, { Location: `http://127.0.0.1:${PORT}/media/signed.png?sig=abc` }); return res.end();
    }
    if (m[2] === '/cancel') { j.status = 'cancelled'; return send(res, 200, { data: pub(j) }); }
    j._polls++; if (j._polls === 1) j.status = 'running'; if (j._polls >= 2) { j.status = 'done'; j.has_file = true; }
    return send(res, 200, { data: pub(j) });
  }
  return err(res, 404, 'NOT_FOUND', 'Unknown endpoint.');
});
function pub(j: any) { const { _polls, _body, ...rest } = j; return rest; }
server.listen(PORT, '127.0.0.1', () => console.log('mock ready', GOOD));

// máy chủ phụ: sai tên miền (HTML 404) và chuyển hướng
http.createServer((req, res) => { res.writeHead(404, { 'Content-Type': 'text/html' }); res.end('<html><body>Not Found - wrong site</body></html>'); }).listen(PORT + 1, '127.0.0.1');
http.createServer((req, res) => { res.writeHead(308, { Location: 'http://localhost:' + PORT + req.url }); res.end(); }).listen(PORT + 2, '127.0.0.1');
