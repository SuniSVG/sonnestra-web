import { ARTES_CHAT } from '@/config/artes-chat';

/**
 * Giới hạn tần suất theo người dùng, bộ nhớ trong tiến trình. Đây là lớp bảo vệ
 * cơ bản: mỗi instance serverless có bộ đếm riêng. Nếu cần chặt hơn thì đếm trong
 * bảng artes_messages (theo created_at) hoặc dùng Redis/Upstash.
 */
const WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();

export function allowChat(userId: string, now = Date.now()): boolean {
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= ARTES_CHAT.rateLimitPerMinute) {
    hits.set(userId, recent);
    return false;
  }
  recent.push(now);
  hits.set(userId, recent);
  if (hits.size > 10_000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  }
  return true;
}
