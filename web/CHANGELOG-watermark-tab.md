# Tab Xóa logo Gemini (ảnh + video), v0.2.0

## Tính năng
- Mục "Xóa logo Gemini" (`nav.watermark`) trong nhóm Assets Helper ở thanh bên và menu điện thoại, trang `/watermark`.
- Ảnh PNG, JPG, WEBP (tối đa 30 MB): xóa logo và tải về PNG không mất chất lượng.
- Video MP4, WEBM, MOV (tối đa 500 MB): xóa logo từng khung hình, xuất MP4 H.264, giữ âm thanh. Có thanh tiến độ và nút Hủy.
- Tối đa 20 file mỗi lần, xử lý tuần tự. Ảnh và video đều hiện bản gốc cạnh bản đã xóa logo.
- File không có logo Gemini được báo rõ và giữ nguyên. Với video, bước detect chạy trước nên video không có logo dừng ngay, không tốn thời gian xuất.
- Chạy hoàn toàn trên trình duyệt, không upload, không đăng nhập, không tốn credit.

## Kỹ thuật
- Engine từ repo `gemini-watermark-remover` (MIT), port có chọn lọc vào `lib/gemini-watermark/` (`core/`, `video/`, `shared`). Xem README trong thư mục.
- Video dùng `mediabunny` (thêm vào `package.json` và `package-lock.json`, phiên bản 1.66.7).
- Module video được nạp lười (dynamic import), chỉ tải khi người dùng chọn video. Trang ảnh không phải tải thêm.
- Cần trình duyệt có WebCodecs (Chrome, Edge mới). Trình duyệt khác sẽ được báo rõ.
- Không dùng: khử nhiễu ONNX (mặc định của repo đang tắt), CLI, userscript, extension.

## Kiểm chứng
- Ảnh: trên 3 ảnh mẫu, kết quả pixel trùng khớp với engine gốc của repo.
- Video: trên video mẫu của repo (8 s, 720p, có audio), frame đã giải mã trùng md5 với bản gốc. Video không có logo được phát hiện và dừng đúng.
- Chưa kiểm chứng: `next build` đầy đủ của project (cài dependency đầy đủ không hoàn tất trong môi trường kiểm thử).

## Khóa i18n
- `nav.watermark` (vi, en, zh).
