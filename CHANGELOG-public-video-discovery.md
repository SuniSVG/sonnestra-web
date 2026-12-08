# Khám phá video công khai (v64)

## Khử trùng lặp lượt xem (v65): 3 giờ

- Quy tắc: mỗi người chỉ được tính một lượt cho mỗi video trong 3 giờ kể từ lượt được tính gần nhất. Lượt lặp chỉ nâng tiến độ xem.
- Người đăng nhập được khóa theo `user_id`. Khách được khóa theo HMAC (khóa bí mật của server) của IP và trình duyệt. IP thô không được lưu.
- Logic nằm trong hàm SQL `record_public_video_view` (migration 031). Hàm dùng khóa theo (video, người) nên các yêu cầu đến đồng thời không thể đếm trùng. Đã thử 40 yêu cầu đồng thời: đúng 1 lượt được tính.
- Dòng cũ từ migration 030 được giữ nguyên, không xóa và không tính lại.
- Hạn chế: khách dùng chung IP qua NAT (ví dụ mạng công ty, 4G) sẽ bị xem là một người nếu cùng trình duyệt. Người xóa cookie không ảnh hưởng vì khóa không dựa trên cookie.

## Migration
- `031_public_video_view_dedupe.sql`: cột `dedupe_key`, hàm `record_public_video_view`. Chạy sau 030.
- `supabase/migrations/030_public_video_discovery.sql`: thêm `view_count` vào `public_videos`, bảng `public_video_views` (lịch sử xem, có tiến độ 0..1), bảng `public_video_searches` (lịch sử tìm kiếm). Trigger tự tăng `view_count`. Chạy migration trước khi deploy.

## Thuật toán (`lib/public-videos/ranking.ts`)
- **Dành cho bạn**: hồ sơ sở thích từ thích (x3), bình luận (x2), xem theo tiến độ, tìm kiếm (x2, suy giảm nhanh). Điểm = độ liên quan với hồ sơ + phổ biến + tương tác + độ mới, trừ phần đã xem, cộng nhiễu cố định theo ngày.
- **Thịnh hành** (khách hoặc người mới): cùng công thức không có phần cá nhân hóa.
- **Tìm kiếm**: khớp tiêu đề mạnh hơn mô tả, bỏ dấu tiếng Việt, khớp đủ ít nhất một nửa từ khóa, cộng điểm cá nhân hóa.
- Trọng số nằm ở đầu hàm `forYou` và `search`, chỉnh được mà không đổi cấu trúc.

## API
- `GET /api/public-videos?sort=&q=&offset=`: danh sách có tìm kiếm, sắp xếp và phân trang (24 video mỗi trang). Người đã đăng nhập được ghi lịch sử tìm kiếm (không ghi trùng trong 2 phút).
- `POST /api/public-videos/[id]/view`: body `{ progress }`. Khử trùng lặp 3 giờ (xem mục trên). Giới hạn tần suất theo người dùng hoặc IP.

## Giao diện
- Trang `/videos`: thanh tìm kiếm, tab sắp xếp, xem trước 8 giây khi rê chuột (tắt tiếng), hiện số lượt xem, lượt thích, bình luận, nút "Xem thêm".
- Trang chi tiết: hiện lượt xem, ghi nhận lượt xem khi bắt đầu, khi tạm dừng và khi xem hết, mục "Tiếp theo cho bạn".

## Kiểm thử
- `tests/public-video-dedupe.test.ts`: khóa khách, thứ tự lấy IP, cửa sổ 3 giờ.
- SQL của migration 028, 030, 031 đã được chạy trên PostgreSQL 16: kiểm tra lượt đầu, lượt lặp, khách, người khác, hết 3 giờ, tiến độ chỉ tăng, race và backfill dữ liệu cũ.
- `tests/public-video-ranking.test.ts`: chuẩn hóa tiếng Việt, tìm kiếm không dấu, thứ tự thịnh hành, cá nhân hóa, phần đã xem, tính ổn định trong ngày.

## Trình xem vuốt ngang (v66)
- Mở video là phát ngay. Nếu trình duyệt chặn phát có tiếng, video phát tắt tiếng và hiện nút "Chạm để bật tiếng".
- Trang `/videos/[id]` là trình xem vuốt ngang kiểu TikTok. Vuốt sang phải (hoặc phím →, nút →) đến video kế tiếp trong danh sách. Vuốt sang trái (hoặc phím ←) quay lại video trước.
- Danh sách trong trình xem lấy đúng sắp xếp và từ khóa đang chọn ở `/videos` (qua `?sort=` và `?q=`).
- Tải trước: video đang xem, 1 video phía trước và 3 video phía sau. Khi còn 3 video chưa xem, tự tải trang kế tiếp của danh sách.
- Video phát lặp lại khi hết. Lượt xem và tiến độ được ghi theo từng video.
- Bình luận, thích và chia sẻ áp dụng cho video đang mở.
