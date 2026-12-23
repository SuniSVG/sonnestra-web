import { ARTES_CHAT } from '@/config/artes-chat';

/**
 * Giới hạn tần suất theo người dùng, bộ nhớ trong tiến trình. Đây là lớp bảo vệ
 * cơ bản: mỗi instance serverless có bộ đếm riêng. Nếu cần chặt hơn thì đếm trong
 * bảng artes_messages (theo created_at) hoặc dùng Redis/Upstash.
 */
const WINDOW_MS = 60_000;

function makeLimiter(limit: number) {
  const hits = new Map<string, number[]>();
  return (userId: string, now = Date.now()): boolean => {
    const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
    if (recent.length >= limit) {
      hits.set(userId, recent);
      return false;
    }
    recent.push(now);
    hits.set(userId, recent);
    if (hits.size > 10_000) {
      for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
    }
    return true;
  };
}

export const allowChat = makeLimiter(ARTES_CHAT.rateLimitPerMinute);
export const allowFeedback = makeLimiter(ARTES_CHAT.feedbackRateLimitPerMinute);
export const allowVoice = makeLimiter(ARTES_CHAT.voiceRateLimitPerMinute);
