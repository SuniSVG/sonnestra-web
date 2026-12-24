import { ARTES_LIMITS } from '@/lib/artes-chat/limits';
import { parseChain } from '@/lib/artes-chat/gemini-chat';

/**
 * Cấu hình chat Artes. CHỈ dùng phía server.
 * Đặt trên Netlify (hoặc .env.local):
 *   ARTES_CHAT_PROVIDER     "gemini" (mặc định: chuỗi model Gemini bằng GEMINI_API_KEY) hoặc "gradio" (quay lại Space cũ)
 *   ARTES_GEMINI_MODELS     chuỗi model Gemini theo thứ tự ưu tiên, cách nhau bằng dấu phẩy (tùy chọn, mặc định xem gemini-chat.ts)
 *   GEMINI_API_KEY          một hoặc nhiều khóa Gemini, cách nhau bằng dấu phẩy hoặc xuống dòng (bắt buộc khi provider là gemini)
 *   ARTES_GRADIO_URL        owner/space hoặc URL đầy đủ (tùy chọn, mặc định huggingface-projects/gemma-3-12b-it)
 *   ARTES_GRADIO_API_NAME   tên endpoint, ví dụ "/chat" (tùy chọn, mặc định tự tìm)
 *   ARTES_GRADIO_HISTORY    "pairs" (mặc định) hoặc "messages"
 *   ARTES_GRADIO_AUTH       "user:pass" nếu Space/link được bảo vệ (tùy chọn)
 *   (Token HF không đặt ở đây: VPS lấy từ kho provider_keys, cùng kho với tạo ảnh/video.)
 *   ARTES_TIMEOUT_MS        ngân sách chờ Gradio cho một lượt (mặc định 240000)
 *   ARTES_WORKER_URL        https://<site>/.netlify/functions/artes-chat-worker-background (production)
 *   ARTES_WORKER_SECRET     khóa bí mật web <-> worker (≥ 32 ký tự). Bắt buộc khi có ARTES_WORKER_URL
 *   ARTES_TRAIN_URL         https://<vps-train>/artes-log/events — nơi lưu hội thoại và phản hồi để huấn luyện
 *   ARTES_TRAIN_SECRET      khóa HMAC web <-> VPS train (≥ 32 ký tự, giống ARTES_LOG_SECRET trên VPS)
 *   ARTES_TRAIN_ENABLED     "false" để tắt việc gửi dữ liệu huấn luyện (mặc định bật khi có URL và khóa)
 *
 * Lưu ý: link *.gradio.live là link chia sẻ tạm thời, đổi khi Gradio khởi động lại.
 * Space ID (owner/space) được @gradio/client tự tra host. Đổi model chỉ cần đổi ARTES_GRADIO_URL rồi deploy lại.
 *
 *   ARTES_MAX_INFLIGHT      (chỉ worker VPS) số tin xử lý song song tối đa, mặc định 4
 */
/**
 * Space Gradio mặc định: Gemma 3 12B (Hugging Face). Tạm thời dùng cho Artes 1.0.
 * Dùng Space ID (owner/space): @gradio/client tự tra đúng host, không cần đoán địa chỉ .hf.space.
 * Ghi đè bằng ARTES_GRADIO_URL (URL đầy đủ hoặc owner/space) khi cần đổi model.
 */
const DEFAULT_GRADIO_URL = 'huggingface-projects/gemma-3-12b-it';

const trainSecret = (process.env.ARTES_TRAIN_SECRET || '').trim();

export const ARTES_CHAT = {
  /** Nhà cung cấp chat. Mặc định Gemini; "gradio" giữ lại để quay lại Space nếu cần. */
  provider: ((process.env.ARTES_CHAT_PROVIDER || 'gemini').trim().toLowerCase() === 'gradio'
    ? 'gradio'
    : 'gemini') as 'gemini' | 'gradio',
  geminiChain: parseChain(process.env.ARTES_GEMINI_MODELS),
  gradioUrl: (process.env.ARTES_GRADIO_URL || DEFAULT_GRADIO_URL).replace(/\/+$/, ''),
  apiName: (process.env.ARTES_GRADIO_API_NAME || '').trim(),
  historyFormat: process.env.ARTES_GRADIO_HISTORY === 'messages' ? 'messages' : 'pairs',
  auth: (process.env.ARTES_GRADIO_AUTH || '').trim(),
  timeoutMs: Number(process.env.ARTES_TIMEOUT_MS) || 240_000,
  workerUrl: (process.env.ARTES_WORKER_URL || '').trim(),
  /** true: web không gọi worker nào; worker trên VPS tự quét Supabase lấy tin đang chờ. */
  workerPoll: (process.env.ARTES_WORKER_POLL || '').trim().toLowerCase() === 'true',
  workerSecret: (process.env.ARTES_WORKER_SECRET || '').trim(),
  /**
   * URL nhận dạng giọng nói trên VPS, ví dụ https://<media>/artes-worker/transcribe.
   * Để trống thì nút ghi âm báo chưa cấu hình. Xem nginx: location = /artes-worker/transcribe.
   */
  transcribeUrl: (process.env.ARTES_TRANSCRIBE_URL || '').trim(),
  trainUrl: (process.env.ARTES_TRAIN_URL || '').trim(),
  trainSecret,
  trainEnabled:
    (process.env.ARTES_TRAIN_ENABLED || 'true').trim().toLowerCase() !== 'false' &&
    !!(process.env.ARTES_TRAIN_URL || '').trim() &&
    trainSecret.length >= 32,

  ...ARTES_LIMITS,
} as const;
