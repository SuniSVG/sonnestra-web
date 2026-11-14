// Cấu hình bản tạo video miễn phí.
// Lưu ý: URL Space nằm trong mã trình duyệt nên ai cũng nhìn thấy được. Hạn mức phải được
// kiểm tra ở máy chủ (lib/db/free-video.ts), không thể chỉ dựa vào giao diện.
export const FREE_VIDEO = {
  spaceUrl: 'https://upsampler-ltx-2-5.hf.space',
  // Lấy từ /gradio_api/info của Space (đã xác nhận). Không dùng fn_index.
  apiName: '/generate_video',
  durationSeconds: 5,
  userDailyLimit: 2,
  // Ngày được tính theo giờ Việt Nam (UTC+7, không có giờ mùa hè)
  utcOffsetHours: 7,
  maxImageBytes: 10 * 1024 * 1024,
  notes: [
    'Bản miễn phí: cần đăng ký và xác nhận email để sử dụng.',
    'Hàng chờ có thể lâu, chất lượng thấp hơn bản chính thức và không đảm bảo ổn định.',
    'Lượt được tính khi bắt đầu tạo, kể cả khi tác vụ thất bại.',
  ],
  notesEn: [
    'Free plan: sign-up and email confirmation are required.',
    'Queues can be long. Quality is lower than the paid version and stability is not guaranteed.',
    'A quota is used when generation starts, even if the job fails.',
  ],
} as const;
