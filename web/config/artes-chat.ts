import { ARTES_LIMITS } from '@/lib/artes-chat/limits';

/**
 * Cấu hình chat Artes. CHỈ dùng phía server.
 * Đặt trên Netlify (hoặc .env.local):
 *   ARTES_GRADIO_URL        https://xxxx.gradio.live                 (bắt buộc, có mặc định)
 *   ARTES_GRADIO_API_NAME   tên endpoint, ví dụ "/chat" (tùy chọn, mặc định tự tìm)
 *   ARTES_GRADIO_HISTORY    "pairs" (mặc định) hoặc "messages"
 *   ARTES_GRADIO_AUTH       "user:pass" nếu Space/link được bảo vệ (tùy chọn)
 *   ARTES_TIMEOUT_MS        ngân sách chờ Gradio cho một lượt (mặc định 240000)
 *   ARTES_WORKER_URL        https://<site>/.netlify/functions/artes-chat-worker-background (production)
 *   ARTES_WORKER_SECRET     khóa bí mật web <-> worker (≥ 32 ký tự). Bắt buộc khi có ARTES_WORKER_URL
 *   ARTES_TRAIN_URL         https://<vps-train>/artes-log/events — nơi lưu hội thoại và phản hồi để huấn luyện
 *   ARTES_TRAIN_SECRET      khóa HMAC web <-> VPS train (≥ 32 ký tự, giống ARTES_LOG_SECRET trên VPS)
 *   ARTES_TRAIN_ENABLED     "false" để tắt việc gửi dữ liệu huấn luyện (mặc định bật khi có URL và khóa)
 *
 * Lưu ý: link *.gradio.live là link chia sẻ tạm thời. Nó đổi khi bạn khởi động lại
 * Gradio, và hết hạn sau một khoảng thời gian. Khi đổi link chỉ cần đổi
 * ARTES_GRADIO_URL rồi deploy lại (không cần migration).
 */
/** Space Gradio mặc định. Có thể ghi đè bằng biến ARTES_GRADIO_URL. */
const DEFAULT_GRADIO_URL = 'https://5687735d0c48048464.gradio.live';

const trainSecret = (process.env.ARTES_TRAIN_SECRET || '').trim();

export const ARTES_CHAT = {
  gradioUrl: (process.env.ARTES_GRADIO_URL || DEFAULT_GRADIO_URL).replace(/\/+$/, ''),
  apiName: (process.env.ARTES_GRADIO_API_NAME || '').trim(),
  historyFormat: process.env.ARTES_GRADIO_HISTORY === 'messages' ? 'messages' : 'pairs',
  auth: (process.env.ARTES_GRADIO_AUTH || '').trim(),
  timeoutMs: Number(process.env.ARTES_TIMEOUT_MS) || 240_000,
  workerUrl: (process.env.ARTES_WORKER_URL || '').trim(),
  /** true: web không gọi worker nào; worker trên VPS tự quét Supabase lấy tin đang chờ. */
  workerPoll: (process.env.ARTES_WORKER_POLL || '').trim().toLowerCase() === 'true',
  workerSecret: (process.env.ARTES_WORKER_SECRET || '').trim(),
  trainUrl: (process.env.ARTES_TRAIN_URL || '').trim(),
  trainSecret,
  trainEnabled:
    (process.env.ARTES_TRAIN_ENABLED || 'true').trim().toLowerCase() !== 'false' &&
    !!(process.env.ARTES_TRAIN_URL || '').trim() &&
    trainSecret.length >= 32,

  ...ARTES_LIMITS,
} as const;
