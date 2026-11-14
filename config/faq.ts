// Nội dung FAQ dùng chung cho giao diện và dữ liệu có cấu trúc (FAQPage JSON-LD).
export interface FaqItem {
  q: string;
  a: string;
}

export const FAQ_ITEMS_VI: FaqItem[] = [
  {
    q: 'Credit được tính như thế nào khi tạo video?',
    a: 'Mỗi video ngắn tiêu chuẩn (thời lượng 5 giây, độ phân giải 720p) tiêu tốn 10 credit. Nếu bạn chọn thời lượng 10 giây hoặc độ phân giải Full HD 1080p, chi phí sẽ là 15 đến 30 credit. Chi phí chính xác luôn được tính toán và hiển thị minh bạch trước khi bạn bấm nút xác nhận tạo video.',
  },
  {
    q: 'Nếu hệ thống tạo video thất bại, credit có được hoàn lại không?',
    a: 'Có. Chúng tôi áp dụng chính sách hoàn trả tự động 100% credit vào tài khoản của bạn ngay khi tác vụ gặp lỗi kỹ thuật hoặc hết thời gian xử lý. Hệ thống ghi nhận nhật ký hoàn credit minh bạch trong bảng điều khiển và đảm bảo không trừ credit oan.',
  },
  {
    q: 'Thời gian hoàn thành một video là bao lâu?',
    a: 'Thông thường mỗi video ngắn từ 5 đến 10 giây được kết xuất trong khoảng 60 đến 120 giây tùy thuộc vào độ phức tạp của mô tả và lưu lượng hàng đợi GPU tại thời điểm đó. Bạn có thể theo dõi tiến độ thời gian thực ngay trên màn hình.',
  },
  {
    q: 'Tôi có toàn quyền sở hữu thương mại video đã tạo không?',
    a: 'Có. Mọi video do tài khoản của bạn tạo ra thuộc toàn quyền sở hữu của bạn, bao gồm quyền phân phối, thương mại hóa, sử dụng chạy quảng cáo trên TikTok, Facebook, YouTube Shorts, sàn thương mại điện tử Shopee/Lazada mà không chịu thêm bất kỳ khoản phí tác quyền nào.',
  },
  {
    q: 'Nền tảng hỗ trợ những định dạng và tỉ lệ khung hình nào?',
    a: 'Chúng tôi hỗ trợ 3 tỉ lệ khung hình chuẩn: 9:16 (video dọc tối ưu cho TikTok, Instagram Reels, Shorts), 16:9 (video ngang cho YouTube, màn hình máy tính), và 1:1 (video vuông cho bài đăng mạng xã hội). Video hoàn thiện ở định dạng MP4 codec H.264 tương thích mọi thiết bị.',
  },
  {
    q: 'Cách thức thanh toán qua chuyển khoản ngân hàng SePay như thế nào?',
    a: 'Sau khi chọn gói credit, màn hình sẽ hiển thị thông tin chuyển khoản kèm mã QR VietQR và mã nội dung đơn hàng (ví dụ: SN829104). Bạn chỉ cần mở ứng dụng ngân hàng quét mã QR hoặc chuyển đúng số tiền với nội dung mã đơn hàng. Cổng SePay sẽ ghi nhận giao dịch và tự động nạp credit vào tài khoản của bạn chỉ sau vài giây.',
  },
  {
    q: 'Tôi có cần cài đặt phần mềm hay có máy tính cấu hình mạnh không?',
    a: 'Không. Toàn bộ quá trình tính toán và dựng video AI được thực hiện trên cụm máy chủ đám mây GPU chuyên dụng. Bạn chỉ cần trình duyệt web trên điện thoại hoặc máy tính thông thường là có thể sử dụng dễ dàng.',
  },
];

export const FAQ_ITEMS_EN: FaqItem[] = [
  {
    q: 'How is credit calculated when I create a video?',
    a: 'A standard short video (5 seconds, 720p) costs 10 credits. If you choose a 10-second duration or Full HD 1080p, the cost is 15 to 30 credits. The exact cost is always calculated and shown before you confirm the video.',
  },
  {
    q: 'If video generation fails, do I get the credits back?',
    a: 'Yes. We automatically refund 100% of the credits to your account as soon as a job hits a technical error or times out. Refund entries are recorded transparently in your dashboard, and we make sure no credits are deducted by mistake.',
  },
  {
    q: 'How long does it take to finish a video?',
    a: 'A short video of 5 to 10 seconds usually renders in about 60 to 120 seconds, depending on how complex the description is and the GPU queue at that time. You can follow the progress in real time on screen.',
  },
  {
    q: 'Do I have full commercial ownership of the videos I create?',
    a: 'Yes. Every video your account creates belongs to you, including the right to distribute and commercialise it, and to run ads on TikTok, Facebook, YouTube Shorts and Shopee/Lazada, without paying any extra licence fees.',
  },
  {
    q: 'Which formats and aspect ratios are supported?',
    a: 'We support 3 standard aspect ratios: 9:16 (vertical, optimised for TikTok, Instagram Reels and Shorts), 16:9 (horizontal for YouTube and desktop screens), and 1:1 (square for social posts). Finished videos are MP4 with H.264 codec, compatible with all devices.',
  },
  {
    q: 'How does bank transfer payment through SePay work?',
    a: 'After you choose a credit pack, the screen shows the transfer details with a VietQR code and your order reference (for example: SN829104). Scan the QR code in your banking app, or transfer the exact amount with the order reference as the note. SePay records the transaction and adds the credits to your account automatically within seconds.',
  },
  {
    q: 'Do I need to install software or have a powerful computer?',
    a: 'No. All AI video computation runs on dedicated cloud GPU servers. You only need a web browser on a phone or an ordinary computer.',
  },
];

