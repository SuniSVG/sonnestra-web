// Cấu hình bản tạo video miễn phí.
// Lưu ý: URL Space nằm trong mã trình duyệt nên ai cũng nhìn thấy được. Hạn mức phải được
// kiểm tra ở máy chủ (lib/db/free-video.ts), không thể chỉ dựa vào giao diện.
export const FREE_VIDEO = {
  spaceUrl: 'https://upsampler-ltx-2-5.hf.space',
  // Lấy từ /gradio_api/info của Space (đã xác nhận). Không dùng fn_index.
  apiName: '/generate_video',
  durationSeconds: 5,
  userDailyLimit: 2,
  // Khách không đăng nhập: thiết bị và mạng (IP) mỗi bên có hạn mức riêng trong ngày.
  guestDailyLimit: 1,
  guestIpDailyLimit: 3,
  // Ngày được tính theo giờ Việt Nam (UTC+7, không có giờ mùa hè)
  utcOffsetHours: 7,
  maxImageBytes: 10 * 1024 * 1024,
  notes: [
    'Bản miễn phí: không cần đăng ký. Đăng nhập để có thêm lượt mỗi ngày.',
    'Hàng chờ có thể lâu, chất lượng thấp hơn bản chính thức và không đảm bảo ổn định.',
    'Lượt được tính khi bắt đầu tạo, kể cả khi tác vụ thất bại.',
  ],
  notesEn: [
    'Free plan: no sign-up needed. Sign in to get more uses each day.',
    'Queues can be long. Quality is lower than the paid version and stability is not guaranteed.',
    'A quota is used when generation starts, even if the job fails.',
  ],
} as const;
