# CHANGELOG — Hệ thống thẻ v7

## Thay đổi
- `app/globals.css`: bộ token thẻ dùng chung
  - `.surface`: thẻ tĩnh (nền, viền, bo góc thống nhất 14px).
  - `.surface-featured`: thẻ nổi bật (viền cam).
  - `.surface-inset`: khối lồng bên trong, hỗ trợ viền nét đứt với `.is-dashed`.
  - `.card-interactive`: chỉ thẻ bấm được mới nâng lên khi hover.
- Sửa lỗi: mọi `.glass-card` và `.card` trước đây đều nảy lên khi hover, kể cả thẻ không bấm được. Nay chỉ thẻ `.card-interactive` có hiệu ứng.
- `.aurora-bg::before` bị ẩn, bỏ các vệt sáng mờ để khớp hệ thống phẳng v2.
- Thêm `.hero-scrim`: lớp tối bên trái hero để chữ đọc được trên desktop, đậm hơn trên mobile.
- Trang chủ: thẻ "Cách tạo video" bỏ bóng màu inline; thẻ gói nạp và thẻ use case dùng `.surface`; chữ tin cậy lớn hơn.
- Thư viện mẫu: thẻ dùng `.surface.card-interactive`, bỏ shadow và nền trùng.
- Trang sản phẩm: thẻ tính năng và thẻ mẫu dùng token mới; ô giá tăng từ 10–11px lên 11–12px.
- Trang video: thẻ video là `.card-interactive`.
- Studio: khung chính, danh sách tác vụ gần đây và trạng thái trống dùng token thẻ.

## Lưu ý dữ liệu
- Cờ `popular` trong `config/pricing.ts` đang gắn cho gói kiểu `plan` (Gói Sáng Tạo), không nằm trong các gói nạp credit hiển thị trên trang chủ. Vì vậy nhãn "Phổ biến nhất" và kiểu nổi bật không hiện. Cần quyết định gói nào nên được đánh dấu.

## Kiểm tra
- `tsc --noEmit`: đạt.
- ESLint các file đã sửa: không lỗi.
- Chụp ảnh thực tế trên Chromium ở 1440, 1280 và 390px: trang chủ, trang sản phẩm.
