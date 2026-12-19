import { ARTES_LIMITS } from '@/lib/artes-chat/limits';

/**
 * Cấu hình chat Artes. CHỈ dùng phía server.
 * Đặt trên Netlify (hoặc .env.local):
 *   ARTES_GRADIO_URL        https://9e5f92fc70ba734265.gradio.live   (bắt buộc)
 *   ARTES_GRADIO_API_NAME   tên endpoint, ví dụ "/chat" (tùy chọn, mặc định tự tìm)
 *   ARTES_GRADIO_HISTORY    "pairs" (mặc định) hoặc "messages"
 *   ARTES_GRADIO_AUTH       "user:pass" nếu Space/link được bảo vệ (tùy chọn)
 *   ARTES_TIMEOUT_MS        ngân sách chờ Gradio cho một lượt (mặc định 240000, background function tối đa 15 phút)
 *   ARTES_WORKER_URL        URL background function, ví dụ https://site.netlify.app/.netlify/functions/artes-worker-background
 *   ARTES_WORKER_SECRET     khóa bí mật giữa web và worker (≥ 32 ký tự). Nếu bỏ trống, worker chạy trong cùng tiến trình (chỉ dùng khi dev)
 *
 * Lưu ý: link *.gradio.live là link chia sẻ tạm thời. Nó đổi khi bạn khởi
 * động lại Gradio, và hết hạn sau một khoảng thời gian. Khi đổi link chỉ cần
 * đổi ARTES_GRADIO_URL rồi deploy lại (không cần migration).
 */
/** Space Gradio mặc định. Có thể ghi đè bằng biến ARTES_GRADIO_URL. */
const DEFAULT_GRADIO_URL = 'https://5687735d0c48048464.gradio.live';

export const ARTES_CHAT = {
  gradioUrl: (process.env.ARTES_GRADIO_URL || DEFAULT_GRADIO_URL).replace(/\/+$/, ''),
  apiName: (process.env.ARTES_GRADIO_API_NAME || '').trim(),
  historyFormat: process.env.ARTES_GRADIO_HISTORY === 'messages' ? 'messages' : 'pairs',
  auth: (process.env.ARTES_GRADIO_AUTH || '').trim(),
  timeoutMs: Number(process.env.ARTES_TIMEOUT_MS) || 240_000,
  workerUrl: (process.env.ARTES_WORKER_URL || '').trim(),
  workerSecret: (process.env.ARTES_WORKER_SECRET || '').trim(),

  ...ARTES_LIMITS,
} as const;
