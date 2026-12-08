# CHANGELOG — Polish v7 (giao diện)

## Thay đổi
- `app/globals.css`: thêm lớp polish v7 gồm
  - Làm mượt chữ, `text-wrap: balance` cho tiêu đề và `pretty` cho đoạn văn.
  - Màu chọn văn bản, màu placeholder, viền ô nhập khi focus (đặt trong `@layer base` để không đè utility).
  - Vùng chạm tối thiểu 40px cho các nút.
  - Class dùng chung mới: `.eyebrow`, `.section-title`, `.section-lead`, `.tabular`, `.fade-to-bg`.
- `components/landing/LandingPage.tsx`:
  - Chân hero mờ dần vào nền trang thay vì cắt ngang.
  - Tăng cỡ chữ mô tả ở thẻ "Ứng dụng thực tế" và danh sách tính năng gói credit (text-xs → text-sm).
  - Tiêu đề và đoạn dẫn section dùng cùng một thang kích thước.

## Kiểm tra
- `tsc --noEmit`: đạt.
- `eslint` trên LandingPage: không lỗi (1 cảnh báo `<img>` có sẵn từ trước).
- Tailwind/PostCSS biên dịch `globals.css`: đạt.
