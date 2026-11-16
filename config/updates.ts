export type UpdateTag = 'new' | 'improved' | 'fix';

export interface ReleaseItem {
  tag: UpdateTag;
  text: string;
  textEn: string;
}

export interface ReleaseNote {
  version: string;
  /** Định dạng YYYY-MM-DD. Bỏ trống nếu chưa rõ ngày phát hành. */
  date?: string;
  title: string;
  titleEn: string;
  items: ReleaseItem[];
}

/** Mới nhất đứng đầu. Thêm bản mới vào đầu mảng khi phát hành. */
export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: 'v5.8',
    date: '2026-11-16',
    title: 'Nhập mã quà tặng nhận token',
    titleEn: 'Redeem gift codes for tokens',
    items: [
      {
        tag: 'new',
        text: 'Nhập mã quà tặng ở trang Hồ sơ để nhận token ngay. Mỗi mã dùng 1 lần cho mỗi tài khoản.',
        textEn: 'Enter a gift code on your Profile page to receive tokens instantly. Each code can be used once per account.',
      },
      {
        tag: 'new',
        text: 'Nhiều mã dành riêng cho khách đã từng mua hàng. Hệ thống báo rõ điều kiện nếu bạn chưa đủ.',
        textEn: 'Many codes are reserved for customers who have purchased before. If you do not qualify yet, you will see exactly why.',
      },
    ],
  },
  {
    version: 'v5.6',
    date: '2026-11-13',
    title: 'Lookbook: kết quả ngay trên canvas và node Bối cảnh',
    titleEn: 'Lookbook: results right on the canvas and the Setting node',
    items: [
      {
        tag: 'new',
        text: 'Node Bối cảnh: mô tả địa điểm bằng chữ và thêm ảnh địa điểm để đặt người mẫu vào đúng nơi đó.',
        textEn: 'Setting node: describe a location in text and add location photos to place the model in the right spot.',
      },
      {
        tag: 'new',
        text: 'Kết quả hiện thành các bảng ngay trên canvas, nối từ node Lookbook, và xuất hiện dần trong lúc tạo.',
        textEn: 'Results appear as boards right on the canvas, connected from the Lookbook node, and fill in gradually while generating.',
      },
      {
        tag: 'improved',
        text: 'Khi hệ thống tạm hết lượt GPU, lookbook tự chạy tiếp và giữ lại ảnh đã tạo xong, không tốn thêm token.',
        textEn: 'When GPU capacity is temporarily used up, the lookbook resumes automatically and keeps finished images at no extra token cost.',
      },
      {
        tag: 'improved',
        text: 'Thanh tiến độ chính xác hơn và có dòng tóm tắt khi xong.',
        textEn: 'More accurate progress bar with a summary line when finished.',
      },
      {
        tag: 'fix',
        text: 'Sửa lỗi ảnh lỗi không được hoàn token khi bảng tổng vẫn thành công.',
        textEn: 'Fixed failed images not being refunded when the summary board still succeeded.',
      },
    ],
  },
  {
    version: 'v5.3',
    date: '2026-11-12',
    title: 'Chính sách đầy đủ hơn và hồ sơ cá nhân',
    titleEn: 'Fuller policies and personal profile',
    items: [
      {
        tag: 'new',
        text: 'Trang Bảo mật hệ thống: xác thực, phiên đăng nhập, mã hóa, phân quyền dữ liệu và cách báo cáo lỗ hổng.',
        textEn: 'System Security page: authentication, sessions, encryption, data access control and how to report vulnerabilities.',
      },
      {
        tag: 'new',
        text: 'Trang Hồ sơ: thêm giới thiệu ngắn, lĩnh vực sáng tạo, màu avatar và mức hoàn thiện hồ sơ.',
        textEn: 'Profile page: add a short bio, creative field, avatar color and profile completion level.',
      },
      {
        tag: 'new',
        text: 'Trang Hồ sơ: gợi ý theo lĩnh vực đã chọn, cài đặt mặc định và danh sách tác vụ gần đây kèm tỷ lệ thành công.',
        textEn: 'Profile page: suggestions based on your chosen field, default settings and recent jobs with success rate.',
      },
      {
        tag: 'improved',
        text: 'Điều khoản, Bảo mật, Hoàn tiền và Tiêu chuẩn nội dung AI: chi tiết hơn, có mục lục và bảng tra cứu.',
        textEn: 'Terms, Security, Refunds and AI Content Standards: more detailed, with a table of contents and a quick reference table.',
      },
      {
        tag: 'improved',
        text: 'Chính sách bảo mật mô tả rõ dữ liệu thu thập, thời hạn lưu trữ và các đối tác xử lý dữ liệu.',
        textEn: 'Privacy Policy now clearly describes the data collected, retention periods and data processing partners.',
      },
    ],
  },
  {
    version: 'v5.2',
    date: '2026-11-12',
    title: 'Giao diện mới, tài khoản và sản phẩm',
    titleEn: 'New interface, accounts and products',
    items: [
      {
        tag: 'new',
        text: 'Trang Hồ sơ: đổi tên hiển thị, xem số dư credit và thống kê tác vụ.',
        textEn: 'Profile page: change your display name, view your credit balance and job statistics.',
      },
      {
        tag: 'new',
        text: 'Trang Cài đặt: chọn tỷ lệ khung hình và độ phân giải mặc định, đăng xuất khỏi mọi thiết bị.',
        textEn: 'Settings page: choose default aspect ratio and resolution, and sign out of all devices.',
      },
      {
        tag: 'new',
        text: 'Trang Sản phẩm: so sánh các động cơ tạo video, ảnh và công cụ hỗ trợ kèm mức credit.',
        textEn: 'Products page: compare video and image engines and support tools, with credit costs.',
      },
      {
        tag: 'new',
        text: 'Trang Cập nhật: theo dõi các thay đổi của từng phiên bản.',
        textEn: 'Updates page: follow the changes in each version.',
      },
      {
        tag: 'improved',
        text: 'Tạo video yêu cầu đăng nhập. Khách chưa đăng nhập được chuyển tới trang đăng nhập.',
        textEn: 'Creating videos requires sign-in. Guests are redirected to the sign-in page.',
      },
      {
        tag: 'improved',
        text: 'Đăng nhập và đăng ký tách thành hai chế độ, đăng ký có ô họ tên và xác nhận điều khoản.',
        textEn: 'Sign-in and sign-up are now separate modes; sign-up includes a name field and terms confirmation.',
      },
      {
        tag: 'improved',
        text: 'Thanh điều hướng gọn hơn, menu tài khoản với avatar, tối ưu cho điện thoại.',
        textEn: 'Slimmer navigation bar, account menu with avatar, optimized for phones.',
      },
    ],
  },
  {
    version: 'v5.1',
    title: 'Giá theo dịch vụ và header bảo mật',
    titleEn: 'Pricing by service and security headers',
    items: [
      {
        tag: 'improved',
        text: 'Pika H3 Flex luôn xuất 768p nên được tính giá như mức 720p. Máy chủ quyết định giá, không tin giá từ trình duyệt.',
        textEn: 'Pika H3 Flex always outputs 768p, so it is priced at the 720p tier. The server sets prices and does not trust prices from the browser.',
      },
      {
        tag: 'improved',
        text: 'Trang tạo video khóa độ phân giải khi chọn Pika và hiển thị nhãn theo dịch vụ đang chọn.',
        textEn: 'The video page locks the resolution when Pika is selected and shows labels based on the chosen service.',
      },
      {
        tag: 'fix',
        text: 'Thêm header X-Frame-Options: DENY để chống nhúng trang trái phép.',
        textEn: 'Added the X-Frame-Options: DENY header to prevent unauthorized embedding.',
      },
    ],
  },
];

export const TAG_LABEL: Record<UpdateTag, string> = {
  new: 'Mới',
  improved: 'Cải thiện',
  fix: 'Sửa lỗi',
};
