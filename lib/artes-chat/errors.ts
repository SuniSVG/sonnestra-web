import type { ArtesErrorCode } from './types';

/** Lỗi có mã ổn định để client hiển thị đúng thông điệp. */
export class ArtesError extends Error {
  constructor(
    public readonly code: ArtesErrorCode,
    message: string,
    public readonly httpStatus = 500,
  ) {
    super(message);
    this.name = 'ArtesError';
  }
}

export const USER_MESSAGES: Record<ArtesErrorCode, string> = {
  unauthorized: 'Bạn cần đăng nhập để dùng Artes.',
  bad_request: 'Nội dung không hợp lệ.',
  not_found: 'Không tìm thấy cuộc trò chuyện.',
  rate_limited: 'Bạn gửi quá nhanh. Vui lòng đợi một chút rồi thử lại.',
  not_configured: 'Artes chưa được cấu hình máy chủ. Vui lòng liên hệ quản trị viên.',
  upstream_unavailable: 'Máy chủ Artes đang khởi động hoặc bận. Thử lại sau ít phút.',
  upstream_timeout: 'Artes trả lời quá lâu. Thử lại hoặc rút ngắn câu hỏi.',
  upstream_schema: 'Máy chủ Artes đã thay đổi giao diện API. Cần cập nhật cấu hình.',
  upstream_error: 'Artes gặp lỗi khi xử lý. Vui lòng thử lại.',
  voice_too_large: 'Đoạn ghi âm quá dài hoặc quá lớn (tối đa 60 giây).',
  insufficient_credits: 'Bạn đã hết lượt miễn phí hôm nay và không đủ token. Nạp thêm token hoặc quay lại sau 00:00.',
  daily_limit: 'Bạn đã dùng hết lượt nhập giọng nói hôm nay. Thử lại sau 00:00.',
  internal: 'Có lỗi không mong muốn. Vui lòng thử lại.',
};
