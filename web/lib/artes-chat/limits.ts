/** Giới hạn dùng chung cho client và server. Không đọc process.env ở đây. */
export const ARTES_LIMITS = {
  maxMessageChars: 8_000,
  maxHistoryTurns: 10,
  maxHistoryChars: 24_000,
  rateLimitPerMinute: 12,
  feedbackRateLimitPerMinute: 60,
  listLimit: 100,
  /** Số ký tự tối đa đọc bằng giọng VieNeu trong một lần (giới hạn của engine). */
  maxSpeechChars: 1_000,
} as const;
