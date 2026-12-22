# v130 — Điều khoản theo luật Việt Nam + giảm giá mốc 2.000đ/30 credit

## Điều khoản (app/terms/page.tsx)
- Cập nhật ngày: Tháng 12 năm 2026. Bổ sung nhà cung cấp là hộ kinh doanh, năng lực hành vi (15–18 tuổi, dưới 15 tuổi), hợp đồng điện tử.
- Thêm: thông báo/gắn nhãn nội dung AI (Luật Trí tuệ nhân tạo 134/2025/QH15, hiệu lực 01/03/2026).
- Dữ liệu cá nhân theo Luật 91/2025/QH15 (hiệu lực 01/01/2026); bỏ tham chiếu Nghị định 13/2023.
- Bỏ "as-is"; cam kết đúng mô tả; hoàn credit khi kết quả không đúng mô tả.
- Trách nhiệm: giới hạn theo 12 tháng thanh toán; loại trừ không áp dụng với tính mạng/sức khỏe, lỗi cố ý, quyền người tiêu dùng.
- Mục mới: quyền người tiêu dùng (Luật 19/2023/QH15), khiếu nại 15 ngày làm việc, hòa giải 30 ngày, bất khả kháng (Điều 156 BLDS 2015), bản tiếng Việt có giá trị pháp lý.
- Thu hồi credit chỉ khi gian lận/hoàn tiền trái phép; tạm khóa phải thông báo và cho 7 ngày giải trình.
- Thay đổi quan trọng: thông báo trước 15 ngày; thay đổi giảm tính năng: thông báo trước 7 ngày.

## Giá gói (config/pricing.ts + supabase/migrations/049_price_rebase_30_credit.sql)
- Tỷ lệ 2.000đ / 30 credit ≈ 66,67đ/credit, làm tròn đến 1.000đ.
- Dùng Thử 30 credit: 15.000đ → 2.000đ
- Nạp Nhanh 60 credit: 29.000đ → 4.000đ
- Nạp Mạnh 120 credit: 55.000đ → 8.000đ (quy đổi 8.000đ/phút, đồng nhất cả 3 gói)
- Gói Khởi Đầu 80 token: 110.000đ → 5.000đ
- Gói Sáng Tạo 200 token: 260.000đ → 13.000đ
- Gói Doanh Nghiệp 500 token: 600.000đ → 33.000đ
- Gói Sản Xuất 1.333 token: 1.500.000đ → 89.000đ
- Đơn hàng cũ giữ nguyên số tiền và credit đã lưu.
