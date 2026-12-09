/**
 * Tính trạng thái sức khỏe của cụm khóa provider (Gemini, HF...). Module thuần, không đụng database.
 * Dữ liệu đầu vào là các dòng provider_keys. Không bao giờ đưa giá trị khóa ra ngoài.
 */

export interface KeyHealthRow {
  id: string;
  provider: string;
  label: string;
  enabled: boolean;
  in_flight: number | null;
  max_concurrent: number | null;
  cooldown_until: string | null;
  cooldown_reason: string | null;
  ok_count: number | null;
  quota_hits: number | null;
  last_used_at: string | null;
  last_error: string | null;
}

export type KeyStatus = 'disabled' | 'exhausted' | 'resting' | 'busy' | 'ready';

export interface KeyHealth {
  id: string;
  provider: string;
  label: string;
  status: KeyStatus;
  /** Lý do nghỉ gần nhất (quota, auth, empty...). Có thể còn sau khi đã hết thời gian nghỉ. */
  reason: string | null;
  cooldownUntil: string | null;
  okCount: number;
  quotaHits: number;
  inFlight: number;
  maxConcurrent: number;
  lastUsedAt: string | null;
  lastError: string | null;
}

export interface ProviderHealth {
  provider: string;
  total: number;
  ready: number;
  busy: number;
  resting: number;
  exhausted: number;
  disabled: number;
  /** Tổng số lần hết quota của mọi khóa trong nhóm. */
  quotaHitsTotal: number;
  okCountTotal: number;
  keysWithError: number;
}

/** Trạng thái một khóa tại thời điểm `now`. Hết quota đang còn hiệu lực được tính là exhausted. */
export function keyStatus(row: KeyHealthRow, now: number): KeyStatus {
  if (!row.enabled) return 'disabled';
  const resting = !!row.cooldown_until && new Date(row.cooldown_until).getTime() > now;
  if (resting) return row.cooldown_reason === 'quota' ? 'exhausted' : 'resting';
  if ((row.in_flight ?? 0) > 0) return 'busy';
  return 'ready';
}

export function toKeyHealth(row: KeyHealthRow, now: number): KeyHealth {
  return {
    id: row.id,
    provider: row.provider,
    label: row.label,
    status: keyStatus(row, now),
    reason: row.cooldown_reason ?? null,
    cooldownUntil: row.cooldown_until ?? null,
    okCount: row.ok_count ?? 0,
    quotaHits: row.quota_hits ?? 0,
    inFlight: row.in_flight ?? 0,
    maxConcurrent: row.max_concurrent ?? 1,
    lastUsedAt: row.last_used_at ?? null,
    lastError: row.last_error ?? null,
  };
}

/** Gom theo nhà cung cấp và đếm trạng thái. Thứ tự nhóm theo tên provider. */
export function summarizeByProvider(keys: KeyHealth[]): ProviderHealth[] {
  const groups = new Map<string, ProviderHealth>();
  for (const k of keys) {
    let g = groups.get(k.provider);
    if (!g) {
      g = { provider: k.provider, total: 0, ready: 0, busy: 0, resting: 0, exhausted: 0, disabled: 0, quotaHitsTotal: 0, okCountTotal: 0, keysWithError: 0 };
      groups.set(k.provider, g);
    }
    g.total++;
    if (k.status === 'ready') g.ready++;
    else if (k.status === 'busy') g.busy++;
    else if (k.status === 'resting') g.resting++;
    else if (k.status === 'exhausted') g.exhausted++;
    else g.disabled++;
    g.quotaHitsTotal += k.quotaHits;
    g.okCountTotal += k.okCount;
    if (k.lastError) g.keysWithError++;
  }
  return [...groups.values()].sort((a, b) => a.provider.localeCompare(b.provider));
}

/** Toàn bộ: danh sách khóa (đã sắp xếp: lỗi trước, rồi theo nhà cung cấp và nhãn) và tổng hợp. */
export function buildKeyHealth(rows: KeyHealthRow[], now = Date.now()): { keys: KeyHealth[]; providers: ProviderHealth[] } {
  const rank: Record<KeyStatus, number> = { exhausted: 0, resting: 1, disabled: 2, busy: 3, ready: 4 };
  const keys = rows
    .map((r) => toKeyHealth(r, now))
    .sort((a, b) => rank[a.status] - rank[b.status] || a.provider.localeCompare(b.provider) || a.label.localeCompare(b.label));
  return { keys, providers: summarizeByProvider(keys) };
}
