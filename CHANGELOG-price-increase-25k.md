# v131 — Tăng giá 4 gói tháng

## Giá gói (config/pricing.ts + supabase/migrations/050_price_increase_25k.sql)
- Gói Khởi Đầu 80 token: 5.000đ → 30.000đ
- Gói Sáng Tạo 200 token: 13.000đ → 65.000đ
- Gói Doanh Nghiệp 500 token: 33.000đ → 105.000đ
- Gói Sản Xuất 1.333 token: 89.000đ → 185.000đ
- Các gói nạp giữ nguyên: Dùng Thử 2.000đ (30 credit), Nạp Nhanh 4.000đ (60 credit), Nạp Mạnh 8.000đ (120 credit), 8.000đ/phút.
- Đơn hàng cũ giữ nguyên số tiền và credit đã lưu.
- Giá thấp nhất trong JSON-LD (app/layout.tsx) tự cập nhật từ config.
