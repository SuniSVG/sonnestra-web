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

export const FAQ_ITEMS_ZH: FaqItem[] = [
  {
    q: '创建视频时如何计算 credit？',
    a: '一段标准短视频（5 秒、720p）消耗 10 个 credit。如果你选择 10 秒时长或 Full HD 1080p，费用为 15 至 30 个 credit。精确费用会在你确认生成视频前计算并清楚显示。',
  },
  {
    q: '视频生成失败，credit 会退还吗？',
    a: '会。任务出现技术错误或超时时，我们会自动将 100% 的 credit 退回你的账户。退款记录会在控制面板中透明显示，我们也确保不会误扣 credit。',
  },
  {
    q: '完成一段视频需要多长时间？',
    a: '通常，5 至 10 秒的短视频需要约 60 至 120 秒完成渲染，具体取决于描述的复杂程度以及当时的 GPU 排队情况。你可以在屏幕上实时查看进度。',
  },
  {
    q: '我创作的视频是否拥有完整的商业所有权？',
    a: '是的。你的账户创建的每个视频都归你所有，包括分发和商业化的权利，以及在 TikTok、Facebook、YouTube Shorts 和 Shopee/Lazada 上投放广告的权利，无需支付任何额外的授权费用。',
  },
  {
    q: '支持哪些格式和画面比例？',
    a: '我们支持 3 种标准画面比例：9:16（竖屏，适合 TikTok、Instagram Reels 和 Shorts）、16:9（横屏，适合 YouTube 和电脑屏幕）以及 1:1（方形，适合社交媒体帖子）。成品视频为 MP4 格式，采用 H.264 编码，兼容所有设备。',
  },
  {
    q: '通过 SePay 银行转账付款如何操作？',
    a: '选择 credit 套餐后，页面会显示转账信息，包括 VietQR 二维码和订单备注码（例如：SN829104）。你可以用银行 App 扫描二维码，或转入准确金额并填写订单备注码。SePay 会记录该笔交易，并在几秒钟内自动将 credit 充入你的账户。',
  },
  {
    q: '我需要安装软件或拥有高性能电脑吗？',
    a: '不需要。所有 AI 视频计算都在专用的云端 GPU 服务器上完成。你只需要手机或普通电脑上的浏览器即可轻松使用。',
  },
];
