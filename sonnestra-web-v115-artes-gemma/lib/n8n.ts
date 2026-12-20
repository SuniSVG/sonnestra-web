import crypto from 'crypto';

/**
 * Cầu nối với n8n (dựng phim từ lookbook).
 * Mọi thông điệp hai chiều đều ký HMAC-SHA256 bằng N8N_WEBHOOK_SECRET trên chuỗi "<timestamp>.<body>".
 * Timestamp chặn replay: lệch quá 5 phút là từ chối.
 */

export const N8N_SIGNATURE_HEADER = 'x-sonnestra-signature';
export const N8N_TIMESTAMP_HEADER = 'x-sonnestra-timestamp';
const MAX_SKEW_SECONDS = 300;
const DISPATCH_TIMEOUT_MS = 15_000;

export function signN8nBody(body: string, timestamp: number, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
}

export function verifyN8nSignature(
  body: string,
  timestampHeader: string | null,
  signatureHeader: string | null,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): boolean {
  if (!timestampHeader || !signatureHeader) return false;
  const ts = Number(timestampHeader);
  if (!Number.isInteger(ts) || Math.abs(nowSeconds - ts) > MAX_SKEW_SECONDS) return false;
  const expected = Buffer.from(signN8nBody(body, ts, secret));
  const received = Buffer.from(signatureHeader);
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

export function getN8nConfig(): { url: string; secret: string } | null {
  const url = process.env.N8N_FILM_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!url || !secret || secret.length < 32) return null;
  return { url, secret };
}

export type DispatchResult = { ok: true } | { ok: false; error: string };

/** Gửi yêu cầu sang n8n. Chỉ xác nhận n8n đã nhận; kết quả phim đến sau qua callback. */
export async function dispatchToN8n(payload: unknown): Promise<DispatchResult> {
  const cfg = getN8nConfig();
  if (!cfg) return { ok: false, error: 'N8N_NOT_CONFIGURED' };

  const body = JSON.stringify(payload);
  const ts = Math.floor(Date.now() / 1000);
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        [N8N_TIMESTAMP_HEADER]: String(ts),
        [N8N_SIGNATURE_HEADER]: signN8nBody(body, ts, cfg.secret),
      },
      body,
      signal: AbortSignal.timeout(DISPATCH_TIMEOUT_MS),
    });
    if (!res.ok) return { ok: false, error: `N8N_HTTP_${res.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.name : 'N8N_UNREACHABLE' };
  }
}
