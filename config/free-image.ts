// Cấu hình bản tạo ảnh miễn phí (Space Z-Image Turbo).
// Lưu ý: URL Space và fnIndex nằm trong mã trình duyệt nên ai cũng nhìn thấy được.
// Hạn mức phải được kiểm tra ở máy chủ (lib/db/free-image.ts), không thể chỉ dựa vào giao diện.
export const FREE_IMAGE = {
  spaceUrl: 'https://mrfakename-z-image-turbo.hf.space',
  // Lấy từ request queue/join trong DevTools. Nếu Space được cập nhật, hai mã này có thể đổi và cần kiểm tra lại.
  fnIndex: 3,
  triggerId: 16,
  width: 1024,
  height: 1024,
  steps: 9,
  promptMax: 500,
  userDailyLimit: 5,
  // Khách không đăng nhập: thiết bị và mạng (IP) mỗi bên có hạn mức riêng trong ngày.
  guestDailyLimit: 3,
  guestIpDailyLimit: 9,
  notes: [
    'Bản miễn phí: không cần đăng ký. Đăng nhập để có thêm lượt mỗi ngày.',
    'Chỉ tạo ảnh từ mô tả bằng chữ, kích thước 1024 x 1024 px.',
    'Hàng chờ có thể lâu, chất lượng và độ ổn định không được đảm bảo.',
    'Lượt được tính khi bắt đầu tạo, kể cả khi tác vụ thất bại.',
  ],
  notesEn: [
    'Free plan: no sign-up needed. Sign in to get more uses each day.',
    'Text-to-image only, at 1024 x 1024 px.',
    'Queues can be long, and quality and stability are not guaranteed.',
    'A quota is used when generation starts, even if the job fails.',
  ],
} as const;
