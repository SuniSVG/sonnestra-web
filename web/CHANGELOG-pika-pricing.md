# Thay đổi: giá và nhãn theo dịch vụ, header bảo mật

- Pika H3 Flex luôn xuất 768p, nên giá được tính như mức 720p. Server quyết định giá, không tin giá từ client.
  - config/pricing.ts: billingResolution, videoCreditCost, providerLabel.
  - app/api/jobs/route.ts: tính cost và provider theo service; lưu resolution đã quy đổi.
- Trang tạo video: khóa độ phân giải khi chọn Pika (hiển thị 768p cố định), tiêu đề và thông báo theo dịch vụ đang chọn.
- next.config.ts: thêm X-Frame-Options: DENY.
- tests/pricing.test.ts: kiểm tra giá Pika/Wan và nhãn provider (đã đưa vào scripts/run-tests.ts).

Chưa làm: 11 placeholder "[Nội dung cần bổ sung bởi chủ sở hữu]" trong các trang chính sách.
