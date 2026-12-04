# Ảnh tham chiếu (web v40) và imageSize (web v41)

- Trang `/create`: giữ ảnh tham chiếu khi đổi giữa Video và Ảnh (FLUX nhận ảnh). Chọn Qwen thì bỏ ảnh đã chọn, vì ô tải ảnh bị ẩn nhưng ảnh trước đây vẫn bị gửi lên và server trả 400.
- Nhãn "(Bắt buộc)" không còn hiện ở chế độ Ảnh khi pipeline còn là Ảnh sang video từ chế độ video.
- Nhãn ô tải ảnh sửa từ 5MB thành 10MB (đúng giới hạn thật), thêm dòng giải thích ảnh được dùng thế nào theo chế độ.
- Cần VPS v22 trở lên để worker thực sự đưa ảnh vào FLUX.
- Gợi ý ảnh tham chiếu: chữ sang video (cả Pika) dùng FLUX dựng khung đầu từ ảnh; chỉ Ảnh sang video mới dùng thẳng ảnh đầu tiên làm khung đầu.

## v41
- `POST /api/v1/jobs` và `/api/jobs` nhận `imageSize: 'hd'` cho job ảnh (lưu vào `options`, VPS v23 đọc). Dùng cho flow Truyện 60s trên desktop; web UI không đổi. Bỏ trống thì giữ mặc định của VPS.
