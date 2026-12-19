/** Trạng thái và hằng số dùng chung cho client và server (không dùng API của Node). */

export const STALE_MS = 5 * 60 * 1000;

/** Tin đang được xử lý: client cần tiếp tục hỏi lại (poll) cho đến khi xong. */
export function isInflight(status: string): boolean {
  return status === 'pending' || status === 'streaming';
}
