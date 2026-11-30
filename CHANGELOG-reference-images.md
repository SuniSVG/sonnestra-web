# Ảnh tham chiếu (web v40) và imageSize (web v41)

- Trang `/create`: giữ ảnh tham chiếu khi đổi giữa Video và Ảnh (FLUX nhận ảnh). Chọn Qwen thì bỏ ảnh đã chọn, vì ô tải ảnh bị ẩn nhưng ảnh trước đây vẫn bị gửi lên và server trả 400.
- Nhãn "(Bắt buộc)" không còn hiện ở chế độ Ảnh khi pipeline còn là Ảnh sang video từ chế độ video.
- Nhãn ô tải ảnh sửa từ 5MB thành 10MB (đúng giới hạn thật), thêm dòng giải thích ảnh được dùng thế nào theo chế độ.
- Cần VPS v22 trở lên để worker thực sự đưa ảnh vào FLUX.
- Gợi ý ảnh tham chiếu: chữ sang video (cả Pika) dùng FLUX dựng khung đầu từ ảnh; chỉ Ảnh sang video mới dùng thẳng ảnh đầu tiên làm khung đầu.

## v41
- `POST /api/v1/jobs` và `/api/jobs` nhận `imageSize: 'hd'` cho job ảnh (lưu vào `options`, VPS v23 đọc). Dùng cho flow Truyện 60s trên desktop; web UI không đổi. Bỏ trống thì giữ mặc định của VPS.

## v51: sửa tải ảnh tham chiếu
- Thêm `lib/upload/reference-mime.ts`: nhận diện định dạng PNG/JPEG/WebP theo `file.type`, chấp nhận `image/jpg`, và đọc đuôi tệp khi trình duyệt để trống `file.type` (một số máy Windows với .webp). Server vẫn kiểm tra chữ ký file.
- Trang `/create` và `/image`: dùng bộ nhận diện trên cho cả kiểm tra phía trình duyệt, body gửi tới `/api/uploads/reference` và `contentType` khi tải lên Storage.
- Ô chọn ảnh chép danh sách tệp trước khi reset, để chọn lại đúng tệp vẫn kích hoạt tải lên.
- Không cần đổi VPS hay migration.

## v61: chọn chế độ Pika và FLUX (cần VPS v29)
- Trang `/create`: thêm **Chế độ Pika** (Text / Khung đầu 1 ảnh / Tham chiếu 1-9 ảnh) khi chọn Pika H3 Flex, và **Chế độ FLUX** (Text / Tham chiếu 1-3 ảnh) khi tạo ảnh bằng FLUX.
- Chế độ tự đồng bộ theo số ảnh: không có ảnh thì là Text; thêm ảnh thì chuyển sang Tham chiếu; khi có nhiều hơn 1 ảnh thì Khung đầu không còn chọn được. Ảnh sang video luôn cố định Khung đầu.
- Pika Reference cho tối đa 9 ảnh; các dịch vụ khác và FLUX vẫn tối đa 3.
- `POST /api/v1/jobs`, `/api/jobs` nhận `pikaMode` (`text` | `first_frame` | `reference`) và `imageMode` (`text` | `reference`). Bỏ trống thì VPS suy ra như cũ, nên các client hiện tại không bị ảnh hưởng.
- Server kiểm tra trước khi trừ credit: sai số ảnh so với chế độ, chế độ Pika cho dịch vụ không phải Pika, FLUX Reference với Qwen. Các trường hợp này trả 400 và không trừ credit.
- Test mới `tests/job-modes.test.ts`. Test schema ảnh cập nhật: 9 ảnh pass, trên 9 bị từ chối. `scripts/run-tests.ts` thoát rõ ràng sau khi xong.
- Trang `/image` riêng chưa có bộ chọn; VPS tự suy ra chế độ FLUX từ số ảnh.

## v62: sửa không chọn được Tham chiếu khi pipeline là Image to Video
- Pipeline Image to Video không còn khóa chế độ Pika ở Khung đầu. Người dùng chọn Text / Khung đầu / Tham chiếu tự do như các pipeline khác.
- Ảnh đầu tiên tải lên ở Image to Video mặc định là Khung đầu; từ ảnh thứ hai hoặc ở pipeline khác thì mặc định là Tham chiếu.
- Dòng mô tả dưới ô ảnh đổi theo chế độ đang chọn (Khung đầu, Tham chiếu Pika, hoặc FLUX dựng khung đầu).
