/** Trạng thái và hằng số dùng chung cho client và server (không dùng API của Node). */

export const STALE_MS = 5 * 60 * 1000;

/** Tin đang được xử lý: client cần tiếp tục hỏi lại (poll) cho đến khi xong. */
export function isInflight(status: string): boolean {
  return status === 'pending' || status === 'streaming';
}

/** Tin có thể dừng: chưa xong và chưa bị thay thế. */
export function isStoppable(status: string): boolean {
  return isInflight(status);
}

/** Tin trợ lý có thể gửi phản hồi: đã có nội dung hoàn chỉnh. */
export function isRateable(status: string): boolean {
  return status === 'complete' || status === 'truncated';
}

/** Sau bao lâu thì hiện gợi ý "đang lâu hơn bình thường". */
export const SLOW_HINT_MS = 60_000;

/** Số giây đã chờ, hiển thị dạng "42s" hoặc "1 phút 5s". */
export function formatWait(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)} phút ${s % 60}s`;
}

export function isSlowWait(ms: number): boolean {
  return ms >= SLOW_HINT_MS;
}
