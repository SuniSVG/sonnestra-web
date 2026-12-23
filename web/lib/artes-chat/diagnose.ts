import type { ArtesErrorCode } from './types';

/**
 * Logic thuần cho chẩn đoán và xử lý lỗi của Artes. Không import module nào
 * có side effect (database, env), để test chạy được độc lập.
 */

export interface ConfigSnapshot {
  gradioUrl: string;
  /** true khi ARTES_GRADIO_URL không được đặt và đang dùng Space mặc định trong code (chỉ để tham khảo). */
  usingDefaultGradioUrl: boolean;
  workerUrlSet: boolean;
  workerSecretLength: number;
  onNetlify: boolean;
}

/** Cảnh báo cấu hình dễ gặp, viết để admin đọc và tự sửa. */
export function configWarnings(c: ConfigSnapshot): string[] {
  const out: string[] = [];
  if (/\.gradio\.live/i.test(c.gradioUrl)) {
    out.push('Link *.gradio.live đổi mỗi lần Gradio khởi động lại. Nếu Space đã dừng, chat sẽ không trả lời.');
  }
  if (c.workerUrlSet && c.workerSecretLength < 32) {
    out.push('ARTES_WORKER_SECRET thiếu hoặc ngắn hơn 32 ký tự. Web sẽ không đưa việc sang worker được.');
  }
  if (c.onNetlify && !c.workerUrlSet) {
    out.push(
      'Đang chạy trên Netlify nhưng chưa đặt ARTES_WORKER_URL. Câu trả lời sẽ được tạo trong function web và dễ bị cắt bởi giới hạn thời gian.',
    );
  }
  return out;
}

/**
 * Kết quả gọi worker. 202/200 là đã đưa vào hàng. 401 nghĩa là khóa bí mật
 * giữa web và worker không khớp, nên báo là lỗi cấu hình chứ không phải máy bận.
 */
export type EnqueueResult = 'queued' | 'not_configured' | 'failed';

export function classifyEnqueueStatus(status: number): EnqueueResult {
  if (status >= 200 && status < 300) return 'queued';
  if (status === 401) return 'not_configured';
  return 'failed';
}

/** Mã lỗi ghi vào tin nhắn khi không đưa được việc vào hàng. */
export function errorCodeForEnqueue(result: EnqueueResult): ArtesErrorCode {
  return result === 'not_configured' ? 'not_configured' : 'upstream_unavailable';
}

const FORMAT_HINT = /incompatible|validation|pydantic|format/i;

/**
 * Gradio có thể dùng ChatInterface kiểu `pairs` (cặp [user, bot]) hoặc `messages`
 * (danh sách {role, content}). Nếu lượt có lịch sử mà Gradio từ chối đúng về định
 * dạng, nên thử định dạng còn lại một lần. Lượt đầu không có lịch sử nên không ảnh hưởng.
 */
export function shouldRetryOtherFormat(code: string, message: string, historyLength: number): boolean {
  return code === 'upstream_error' && historyLength > 0 && FORMAT_HINT.test(message);
}

export function otherHistoryFormat(current: 'pairs' | 'messages'): 'pairs' | 'messages' {
  return current === 'pairs' ? 'messages' : 'pairs';
}

/**
 * Phân loại lỗi kết nối Gradio. 404 hoặc "không truy cập được Space" là lỗi cấu hình
 * (sai ARTES_GRADIO_URL, Space không tồn tại hoặc không công khai), không phải máy bận.
 */
export function connectErrorCode(message: string): 'not_configured' | 'upstream_unavailable' {
  return /\b404\b|could not be accessed|Space .* could not/i.test(message) ? 'not_configured' : 'upstream_unavailable';
}
