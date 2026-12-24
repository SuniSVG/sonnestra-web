# Thay đổi: cập nhật bảng giá credit

Áp dụng bảng giá mới cho 6 gói nạp credit. Giá thật được server tính từ `CREDIT_PACKS` khi tạo đơn, nên cần cập nhật cả code và DB.

## Bảng giá mới

| Gói | Credit | Giá |
|---|---|---|
| Dùng Thử | 30 | 15.000 đ |
| Nạp Nhanh | 60 | 30.000 đ |
| Gói Khởi Đầu | 240 | 110.000 đ |
| Gói Sáng Tạo (phổ biến nhất) | 600 | 260.000 đ |
| Gói Doanh Nghiệp | 1.500 | 600.000 đ |
| Gói Sản Xuất | 4.000 | 1.500.000 đ |

## Thay đổi trong code
- `config/pricing.ts`: thay `CREDIT_PACKS` bằng 6 gói trên, cập nhật số credit và mô tả tính năng. Bỏ Token 200/500/1000 và gói tháng Pro/Business khỏi danh sách bán.
- `app/layout.tsx`: giá trong JSON-LD đổi từ 99.000 sang 15.000 (gói thấp nhất).
- `app/pricing/page.tsx`: mục "Gói Đăng Ký Tháng" chỉ hiển thị khi còn gói tháng đang bán.
- `tests/`: cập nhật số tiền trong comment và payload kiểm thử.

## Thay đổi trong DB
- `supabase/migrations/013_update_pricing_table.sql`: upsert 6 gói, tắt các gói cũ (không xóa dòng vì khóa ngoại từ `orders` và `profiles`).

## Lưu ý
- Đơn hàng đang chờ thanh toán giữ nguyên giá và số credit lúc tạo.
- Người dùng đang có gói tháng còn hạn sẽ mất giới hạn chạy đồng thời tăng thêm khi gói tháng không còn trong `CREDIT_PACKS`. Họ vẫn giữ credit đã cấp. Nếu cần giữ quyền lợi này đến hết hạn, phải giữ lại định nghĩa gói tháng trong code.
- Bảng giá dùng từ "Token" nhưng code và giao diện vẫn dùng "Credit". Nếu muốn đổi nhãn hiển thị, cần sửa nhiều chuỗi trong giao diện.
