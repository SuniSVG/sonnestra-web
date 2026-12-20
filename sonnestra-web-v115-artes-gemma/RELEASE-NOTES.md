# Sonnestra Web v0.3.0

Ngày: 15/12/2026. Thay đổi so với v0.2.0.

## Thêm mới
- Nhóm menu "Công cụ" (thanh bên và menu điện thoại), gồm:
  - Xóa logo Gemini (`/watermark`), chuyển từ nhóm Assets Helper sang.
  - Nén ảnh (`/image-compressor`).
- Khóa i18n `nav.groupTools`, `nav.imageCompressor` (vi, en, zh).

## Lưu ý
- "Nén ảnh" mở trang công khai `/image-compressor` (có thanh điều hướng riêng, nằm ngoài khung ứng dụng). Trang này vẫn được tìm kiếm và giữ nguyên SEO.

## Triển khai
- Không đổi biến môi trường, migration, API hay VPS.

---

# Sonnestra Web v0.2.0

Ngày: 15/12/2026. Thay đổi so với v0.1.0 (bản đầu nhận được).

## Thêm mới
- Tab "Xóa logo Gemini" (`/watermark`) trong nhóm Assets Helper, ở thanh bên và menu điện thoại.
- Xóa logo sao Gemini khỏi ảnh (PNG, JPG, WEBP, tối đa 30 MB) và xuất PNG.
- Xóa logo sao Gemini khỏi video (MP4, WEBM, MOV, tối đa 500 MB), xuất MP4 H.264 và giữ âm thanh. Có tiến độ và nút Hủy.
- Chạy hoàn toàn trên trình duyệt: không upload, không đăng nhập, không tốn credit. Video cần Chrome hoặc Edge mới (WebCodecs).

## Kỹ thuật
- Engine lấy từ `gemini-watermark-remover` v1.0.48 (MIT), port vào `lib/gemini-watermark/`. Xem `lib/gemini-watermark/README.md`.
- Thêm dependency `mediabunny` ^1.46.0 (đã cập nhật `package-lock.json`, cài thực tế 1.66.7).
- Module video nạp lười, chỉ tải khi chọn video.
- Thêm khóa i18n `nav.watermark` (vi, en, zh).

## Kiểm chứng
- Ảnh mẫu: kết quả khớp pixel với engine gốc.
- Video mẫu: frame giải mã khớp md5 với engine gốc. Video không có logo được phát hiện và dừng.
- Chưa chạy `next build` đầy đủ. Chạy `npm install && npm run build` trước khi deploy.

## Triển khai
- Không đổi biến môi trường, không đổi migration Supabase, không đổi API.
- Không cần thay đổi VPS cho tính năng này.
