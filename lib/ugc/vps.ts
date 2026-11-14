import { z } from 'zod';
import { signN8nBody, N8N_SIGNATURE_HEADER, N8N_TIMESTAMP_HEADER } from '../n8n';
import { UGC_DURATIONS } from '../../config/ugc';

/**
 * Kết nối tới worker UGC trên VPS. Chỉ chạy trên máy chủ.
 * Biến môi trường: UGC_VPS_URL (ví dụ https://ugc.example.com) và UGC_VPS_SECRET (ít nhất 32 ký tự,
 * giống hệt trên VPS). Mọi yêu cầu được ký HMAC-SHA256 trên "<timestamp>.<body>", cùng cơ chế với n8n.
 * Hợp đồng endpoint xem docs/ugc-vps-contract.md.
 */

const HEALTH_TIMEOUT_MS = 8_000;
const SUBMIT_TIMEOUT_MS = 15_000;

export interface UgcVpsConfig {
  url: string;
  secret: string;
}

export function getUgcVpsConfig(env: Record<string, string | undefined> = process.env): UgcVpsConfig | null {
  const url = env.UGC_VPS_URL;
  const secret = env.UGC_VPS_SECRET;
  if (!url || !secret || secret.length < 32) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
      return null; // Không gửi khóa qua kết nối không mã hóa
    }
  } catch {
    return null;
  }
  return { url: url.replace(/\/+$/, ''), secret };
}

export const ugcJobRequestSchema = z.object({
  videoId: z.string().uuid(),
  promptId: z.string().min(1).max(40),
  title: z.string().min(1).max(120),
  prompt: z.string().min(10).max(1200),
  durationSec: z.union([
    z.literal(UGC_DURATIONS[0]),
    z.literal(UGC_DURATIONS[1]),
    z.literal(UGC_DURATIONS[2]),
    z.literal(UGC_DURATIONS[3]),
  ]),
});

export type UgcJobRequest = z.infer<typeof ugcJobRequestSchema>;

export type UgcVpsResult<T = Record<string, unknown>> =
  | ({ ok: true; latencyMs: number } & T)
  | { ok: false; error: string };

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

/** Gọi VPS có ký. body rỗng với GET. */
async function signedFetch(
  cfg: UgcVpsConfig,
  method: 'GET' | 'POST',
  path: string,
  body: string,
  timeoutMs: number,
  fetchImpl: FetchLike,
  nowSeconds: number
): Promise<Response> {
  const ts = nowSeconds;
  const headers: Record<string, string> = {
    [N8N_TIMESTAMP_HEADER]: String(ts),
    [N8N_SIGNATURE_HEADER]: signN8nBody(body, ts, cfg.secret),
  };
  if (method === 'POST') headers['content-type'] = 'application/json';
  return fetchImpl(`${cfg.url}${path}`, {
    method,
    headers,
    body: method === 'POST' ? body : undefined,
    signal: AbortSignal.timeout(timeoutMs),
    redirect: 'error',
  });
}

function describeError(err: unknown): string {
  if (err instanceof Error) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') return 'VPS_TIMEOUT';
    return 'VPS_UNREACHABLE';
  }
  return 'VPS_UNREACHABLE';
}

/** Kiểm tra VPS còn sống và khóa đã khớp (VPS trả 401 nếu sai khóa). */
export async function checkUgcVps(
  cfg: UgcVpsConfig,
  fetchImpl: FetchLike = fetch,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): Promise<UgcVpsResult<{ worker?: unknown }>> {
  const started = Date.now();
  try {
    const res = await signedFetch(cfg, 'GET', '/health', '', HEALTH_TIMEOUT_MS, fetchImpl, nowSeconds);
    if (res.status === 401 || res.status === 403) return { ok: false, error: 'VPS_BAD_SECRET' };
    if (!res.ok) return { ok: false, error: `VPS_HTTP_${res.status}` };
    const data = (await res.json().catch(() => null)) as { worker?: unknown } | null;
    return { ok: true, latencyMs: Date.now() - started, worker: data?.worker };
  } catch (err) {
    return { ok: false, error: describeError(err) };
  }
}

/** Gửi một việc tạo video sang VPS. ok=true nghĩa là VPS đã nhận việc, chưa có nghĩa là video xong. */
export async function submitUgcJob(
  cfg: UgcVpsConfig,
  job: UgcJobRequest,
  fetchImpl: FetchLike = fetch,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): Promise<UgcVpsResult<{ remoteId?: string }>> {
  const body = JSON.stringify(job);
  const started = Date.now();
  try {
    const res = await signedFetch(cfg, 'POST', '/ugc/jobs', body, SUBMIT_TIMEOUT_MS, fetchImpl, nowSeconds);
    if (res.status === 401 || res.status === 403) return { ok: false, error: 'VPS_BAD_SECRET' };
    if (res.status === 429) return { ok: false, error: 'VPS_BUSY' };
    if (res.status !== 202 && !res.ok) return { ok: false, error: `VPS_HTTP_${res.status}` };
    const data = (await res.json().catch(() => null)) as { id?: unknown } | null;
    const remoteId = typeof data?.id === 'string' ? data.id.slice(0, 80) : undefined;
    return { ok: true, latencyMs: Date.now() - started, remoteId };
  } catch (err) {
    return { ok: false, error: describeError(err) };
  }
}
