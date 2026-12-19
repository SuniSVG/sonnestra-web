/** Giới hạn dùng chung cho client và server. Không đọc process.env ở đây. */
export const ARTES_LIMITS = {
  maxMessageChars: 8_000,
  maxHistoryTurns: 10,
  maxHistoryChars: 24_000,
  rateLimitPerMinute: 12,
  listLimit: 100,
} as const;
