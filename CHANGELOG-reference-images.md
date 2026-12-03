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

## v63: sửa React #418 (hydration) trên trang /create
- `hooks/use-session.ts`: lần render đầu luôn là trạng thái "đang kiểm tra" giống server. Trước đây nếu lấy phiên đã có sẵn ngay lúc khởi tạo, một phần Suspense được hydrate muộn sẽ lệch HTML server, làm React bỏ qua việc gắn sự kiện và nút không bấm được.
- Lỗi này có từ v60 (khi thêm chặn theo phiên), không phải do chế độ Pika/FLUX.
- Đã kiểm tra trên Chromium với phiên đăng nhập giả: không còn lỗi hydration, các chế độ Khung đầu / Tham chiếu chuyển đúng.
- Lỗi CSP từ `email-decode.min.js` (Cloudflare) và `/.netlify/scripts/hud` (Netlify) không sửa được trong code: cần tắt Email Address Obfuscation trên Cloudflare và tắt HUD/Drawer trên Netlify.

## v64: nút gửi bị kẹt và polling quá dày
- `/api/uploads/reference` cho tối đa 9 ảnh mỗi lần (trước là 3, nên Pika Reference 4-9 ảnh bị từ chối).
- Trang `/create`: có timeout cho việc tải ảnh (30s cho cấp URL, 120s mỗi ảnh) và gửi tác vụ (60s). Hết giờ thì hiện thông báo và nút được mở lại thay vì treo mãi. Thông báo nhắc kiểm tra danh sách tác vụ trước khi gửi lại, vì tác vụ có thể đã được tạo trên server.
- Polling `jobs` không chạy khi tab ẩn, và tải lại ngay khi quay lại tab.
- Chỉ báo số dư cho navbar khi số dư thực sự đổi, nên không còn kéo theo lượt `/api/tokens` mỗi 5 giây.
- Nếu nút vẫn kẹt sau bản này, nguyên nhân nằm ở phía mạng hoặc Supabase Storage (request tải ảnh chưa hoàn tất); cần xem trạng thái của request tải ảnh trong tab Network.

## v65: giảm polling lặp lại
- Trang chi tiết job `/jobs/[id]`: trước đây gọi API mỗi 6 giây mãi mãi, kể cả khi job đã xong. Giờ dừng hẳn khi job ở trạng thái kết thúc (done, failed, cancelled, refunded), và không gọi khi tab ẩn.
- Dashboard: làm mới 8 giây khi có job đang chạy, còn lại 60 giây. Không làm mới khi tab ẩn; quay lại tab thì làm mới ngay.
- Trang tạo video `/create`: 5 giây khi có job chờ hoặc đang chạy, 30 giây khi nhàn rỗi.
- Đã kiểm chứng trên Chromium với phản hồi giả: job đã xong không còn bị gọi; job đang chạy vẫn 6 giây/lần; trang tạo video nhàn rỗi gần như không gọi thêm.

## v66: giảm dữ liệu và video tải về
- `GET /api/jobs`: trước đây trả toàn bộ lịch sử job của người dùng mỗi lần làm mới (5-8 giây/lần ở mỗi tab). Giờ chỉ trả 50 job gần nhất, tối đa 100 qua `?limit=`, kèm `Cache-Control: private, no-store`.
- Gallery mẫu (`SampleGallery`): video chỉ tải khi người dùng hover lần đầu, không preload mọi mẫu khi mở trang.
- Trang đăng nhập: video nền chỉ tải trên màn hình rộng và khi không bật tiết kiệm dữ liệu; không preload.
- `next.config.ts`: `/videos`, `/images`, `/brand` có `Cache-Control: public, max-age=86400` để trình duyệt không tải lại mỗi lần.
- Chưa làm: cache HTML. Xem ghi chú về nonce CSP ở trên; cần quyết định trước khi thay đổi.

## v67: chống lạm dụng và tấn công (cần chạy migration 030)
- Migration `030_distributed_rate_limits.sql`: bảng `rate_limit_hits` và hàm `consume_rate_limit`, dùng chung giữa mọi instance. Chạy trong Supabase SQL Editor trước khi deploy.
- `lib/security/ip-rate-limit.ts`: `enforceIpLimit` (theo IP) và `enforceUserLimit` (theo tài khoản), trả 429 kèm `Retry-After`. Lỗi DB thì cho qua và ghi log, không chặn toàn bộ API.
- Áp dụng: `/api/orders/[id]/status` 60/phút theo IP; webhook n8n và SePay 120/phút theo IP; `/api/v1/health` 120/phút theo IP; mọi request `/api/v1` 300/phút theo IP trước khi tra API key; `/api/tokens` 60/phút theo tài khoản.
- `middleware.ts`: chặn sớm đường dẫn dò quét (`.env`, `.git`, `wp-admin`, `wp-login.php`, `xmlrpc.php`, `phpmyadmin`, đuôi `.php/.asp/.aspx/.jsp/.cgi`) bằng 404 không render trang.
- Bộ đếm trong bộ nhớ (`checkRateLimit`) của từng instance không đủ chống tấn công phân tán; các endpoint quan trọng đã chuyển sang bộ đếm DB.
- Cần làm thêm ở tầng hạ tầng: Cloudflare (WAF, rate limit, bot protection) và giới hạn/cảnh báo chi tiêu trên Netlify.

## v68: sửa lỗi tải ảnh tham chiếu bị 413 (HTTP 413 error)
- Nguyên nhân: `createBrowserClient` của `@supabase/ssr` mặc định trả về MỘT client dùng chung (singleton) trong trình duyệt. `createSupabaseStorageClient()` vì thế nhận lại client Auth đã tạo trước đó (địa chỉ `origin/_sb`), nên ảnh bị tải qua proxy Netlify và bị chặn 413 thay vì đi thẳng tới Supabase.
- `lib/supabase/browser.ts`: thêm `isSingleton: false` cho `createSupabaseStorageClient()`.
- Sau khi deploy, request `PUT .../upload/sign/reference-images` phải có host là `<project>.supabase.co`. Không cần đổi VPS hay migration.

## v69: hiển thị ảnh xem trước (khung đầu) khi job video đang chạy
- Route mới `GET /api/jobs/[id]/preview`: chỉ chủ job (hoặc admin) xem được, chuyển hướng tới link có chữ ký trên media server. Trả 404 nếu chưa có ảnh.
- `lib/jobs/preview.ts`: đọc key ảnh từ `result_text` (`{"preview": "..."}`), chỉ áp dụng cho job video.
- Trang `/create`: mỗi job có khung đầu hiện ảnh ngay bên trên mô tả, kèm chú thích đang tạo video hoặc đã dùng khung này.
- Cần VPS v35 trở lên để worker lưu ảnh xem trước. Không cần migration.

## v70: ảnh gốc (base) và ảnh tham chiếu, hướng dẫn sử dụng
- Ảnh đầu tiên luôn là **ảnh gốc**; từ ảnh thứ 2 là **ảnh tham chiếu**. Chỉ tải 1 ảnh thì ảnh đó làm ảnh gốc, không cần tham chiếu.
- Nút "Làm ảnh gốc" trên mỗi ảnh tham chiếu để đổi thứ tự. Thẻ "Ảnh gốc" / "Tham chiếu N" hiện trên từng ảnh.
- Hướng dẫn ngắn luôn hiện, hướng dẫn chi tiết mở bằng "Hướng dẫn chi tiết" (các bước, ví dụ ghép 2 người, ảnh nên dùng và nên tránh).
- Giới hạn 3 ảnh (gồm ảnh gốc) cho mọi job ảnh và video. Schema và `create-job` đồng bộ với giới hạn này.
- Trang `/create` và `/image` dùng cùng cách hiển thị.
- Cần VPS v36 trở lên.
