# Ảnh tham chiếu (web v40) và imageSize (web v41)

- Trang `/create`: giữ ảnh tham chiếu khi đổi giữa Video và Ảnh (FLUX nhận ảnh). Chọn Qwen thì bỏ ảnh đã chọn, vì ô tải ảnh bị ẩn nhưng ảnh trước đây vẫn bị gửi lên và server trả 400.
- Nhãn "(Bắt buộc)" không còn hiện ở chế độ Ảnh khi pipeline còn là Ảnh sang video từ chế độ video.
- Nhãn ô tải ảnh sửa từ 5MB thành 10MB (đúng giới hạn thật), thêm dòng giải thích ảnh được dùng thế nào theo chế độ.
- Cần VPS v22 trở lên để worker thực sự đưa ảnh vào FLUX.
- Gợi ý ảnh tham chiếu: chữ sang video (cả Pika) dùng FLUX dựng khung đầu từ ảnh; chỉ Ảnh sang video mới dùng thẳng ảnh đầu tiên làm khung đầu.

## v41
- `POST /api/v1/jobs` và `/api/jobs` nhận `imageSize: 'hd'` cho job ảnh (lưu vào `options`, VPS v23 đọc). Dùng cho flow Truyện 60s trên desktop; web UI không đổi. Bỏ trống thì giữ mặc định của VPS.

## v70: sửa lỗi không tải được ảnh tham chiếu ở trang Tạo ảnh
- `app/(app)/image/page.tsx`: trước đây hàm chọn file đọc danh sách file sau khi đã xóa giá trị ô chọn. Trên trình duyệt, việc xóa làm danh sách file rỗng, nên ảnh bị bỏ qua và không có thông báo. Giờ danh sách được chép ra mảng trước khi xóa giá trị ô chọn.
- Không đổi API, schema, bucket hay VPS.

## v71: thư viện shot mẫu hiện video thay vì ảnh
- `components/minimal-ads/ShotSampleLibrary.tsx`: mỗi shot là một clip 4 giây (`public/shot-samples/motions/<id>.mp4`). Di chuột để xem, chạm để phát/dừng trên cảm ứng. Khung đầu làm poster.
- Thêm 47 clip mẫu vào `public/shot-samples/motions/` (copy từ `docs/shot-library/product-standin/motions` của VPS, khớp đủ 47 id).
- Thư mục `frames/` vẫn giữ để làm poster.

## v72: font phụ đề và xem trước video ở Dịch video
- Thêm `public/fonts/NotoSans-Regular.ttf` (Noto Sans Regular, có đủ ký tự tiếng Việt). Trước đây trình duyệt tải `/fonts/NotoSans-Regular.ttf` và nhận 404, nên không render được phụ đề.
- `components/translate/TranslateStudio.tsx`: ngay sau khi chọn file, hiện trình phát xem trước video (hoặc âm thanh) của file gốc. File không phát được thì có thông báo gợi ý dùng MP4 (H.264).

## v73: chọn model nhận dạng và NLLB-200 ở Dịch video
- `components/translate/TranslateStudio.tsx`: thêm dropdown "Model nhận dạng" với Whisper Base (mặc định), Small và Medium, kèm dung lượng và ghi chú. Trước đây luôn dùng Base.
- Thêm NLLB-200 (offline, ~600 MB) vào danh sách bộ dịch. Lựa chọn này có sẵn trong registry nhưng trước đây chưa hiện trên giao diện.
- Khi chọn model cần WebGPU mà trình duyệt không có, hiện cảnh báo về tốc độ.
- Chưa đổi token: giá dịch không phụ thuộc model.

## v74: hàng chờ Minimal Ads
- Job Minimal Ads đi vào làn riêng trên VPS, mặc định 1 job render cùng lúc (`MINIMAL_ADS_CONCURRENCY`), để tránh hết RAM khi dùng Remotion.
- `GET /api/jobs/[id]` trả thêm `queue.ahead`: số job đứng trước khi job đang chờ.
- Trang Minimal Ads hiện "đang chờ · còn N video phía trước".
- Đặt `MINIMAL_ADS_CONCURRENCY` trên Netlify giống với VPS để số liệu chính xác.

