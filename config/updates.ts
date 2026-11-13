export type UpdateTag = 'new' | 'improved' | 'fix';

export interface ReleaseItem {
  tag: UpdateTag;
  text: string;
}

export interface ReleaseNote {
  version: string;
  /** Định dạng YYYY-MM-DD. Bỏ trống nếu chưa rõ ngày phát hành. */
  date?: string;
  title: string;
  items: ReleaseItem[];
}

/** Mới nhất đứng đầu. Thêm bản mới vào đầu mảng khi phát hành. */
export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: 'v5.6',
    date: '2026-11-13',
    title: 'Lookbook: kết quả ngay trên canvas và node Bối cảnh',
    items: [
      { tag: 'new', text: 'Node Bối cảnh: mô tả địa điểm bằng chữ và thêm ảnh địa điểm để đặt người mẫu vào đúng nơi đó.' },
      { tag: 'new', text: 'Kết quả hiện thành các bảng ngay trên canvas, nối từ node Lookbook, và xuất hiện dần trong lúc tạo.' },
      { tag: 'improved', text: 'Khi hệ thống tạm hết lượt GPU, lookbook tự chạy tiếp và giữ lại ảnh đã tạo xong, không tốn thêm token.' },
      { tag: 'improved', text: 'Thanh tiến độ chính xác hơn và có dòng tóm tắt khi xong.' },
      { tag: 'fix', text: 'Sửa lỗi ảnh lỗi không được hoàn token khi bảng tổng vẫn thành công.' },
    ],
  },
  {
    version: 'v5.3',
    date: '2026-11-12',
    title: 'Chính sách đầy đủ hơn và hồ sơ cá nhân',
    items: [
      { tag: 'new', text: 'Trang Bảo mật hệ thống: xác thực, phiên đăng nhập, mã hóa, phân quyền dữ liệu và cách báo cáo lỗ hổng.' },
      { tag: 'new', text: 'Trang Hồ sơ: thêm giới thiệu ngắn, lĩnh vực sáng tạo, màu avatar và mức hoàn thiện hồ sơ.' },
      { tag: 'new', text: 'Trang Hồ sơ: gợi ý theo lĩnh vực đã chọn, cài đặt mặc định và danh sách tác vụ gần đây kèm tỷ lệ thành công.' },
      { tag: 'improved', text: 'Điều khoản, Bảo mật, Hoàn tiền và Tiêu chuẩn nội dung AI: chi tiết hơn, có mục lục và bảng tra cứu.' },
      { tag: 'improved', text: 'Chính sách bảo mật mô tả rõ dữ liệu thu thập, thời hạn lưu trữ và các đối tác xử lý dữ liệu.' },
    ],
  },
  {
    version: 'v5.2',
    date: '2026-11-12',
    title: 'Giao diện mới, tài khoản và sản phẩm',
    items: [
      { tag: 'new', text: 'Trang Hồ sơ: đổi tên hiển thị, xem số dư credit và thống kê tác vụ.' },
      { tag: 'new', text: 'Trang Cài đặt: chọn tỷ lệ khung hình và độ phân giải mặc định, đăng xuất khỏi mọi thiết bị.' },
      { tag: 'new', text: 'Trang Sản phẩm: so sánh các động cơ tạo video, ảnh và công cụ hỗ trợ kèm mức credit.' },
      { tag: 'new', text: 'Trang Cập nhật: theo dõi các thay đổi của từng phiên bản.' },
      { tag: 'improved', text: 'Tạo video yêu cầu đăng nhập. Khách chưa đăng nhập được chuyển tới trang đăng nhập.' },
      { tag: 'improved', text: 'Đăng nhập và đăng ký tách thành hai chế độ, đăng ký có ô họ tên và xác nhận điều khoản.' },
      { tag: 'improved', text: 'Thanh điều hướng gọn hơn, menu tài khoản với avatar, tối ưu cho điện thoại.' },
    ],
  },
  {
    version: 'v5.1',
    title: 'Giá theo dịch vụ và header bảo mật',
    items: [
      { tag: 'improved', text: 'Pika H3 Flex luôn xuất 768p nên được tính giá như mức 720p. Máy chủ quyết định giá, không tin giá từ trình duyệt.' },
      { tag: 'improved', text: 'Trang tạo video khóa độ phân giải khi chọn Pika và hiển thị nhãn theo dịch vụ đang chọn.' },
      { tag: 'fix', text: 'Thêm header X-Frame-Options: DENY để chống nhúng trang trái phép.' },
    ],
  },
];

export const TAG_LABEL: Record<UpdateTag, string> = {
  new: 'Mới',
  improved: 'Cải thiện',
  fix: 'Sửa lỗi',
};
