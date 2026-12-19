/**
 * Giới hạn tần suất trong bộ nhớ của tiến trình. Trên Netlify mỗi instance có bộ nhớ riêng,
 * nên đây chỉ là lớp bảo vệ cơ bản, không phải giới hạn chặt.
 */
export const ARTES_RATE_LIMIT = 10;
export const ARTES_RATE_WINDOW_MS = 60_000;

const hits = new Map<string, number[]>();

export type RateResult = { ok: true } | { ok: false; retryAfterS: number };

export function checkArtesRate(
  key: string,
  now: number = Date.now(),
  limit: number = ARTES_RATE_LIMIT,
  windowMs: number = ARTES_RATE_WINDOW_MS,
): RateResult {
  if (hits.size > 10_000) hits.clear();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    const retryAfterMs = windowMs - (now - recent[0]);
    hits.set(key, recent);
    return { ok: false, retryAfterS: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
  }
  recent.push(now);
  hits.set(key, recent);
  return { ok: true };
}
