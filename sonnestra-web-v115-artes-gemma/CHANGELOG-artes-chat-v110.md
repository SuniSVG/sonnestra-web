# v110: chẩn đoán và sửa lỗi "Artes không trả lời"

## Nguyên nhân thường gặp (theo thứ tự nên kiểm tra)
1. **Link Gradio hết hạn.** Mặc định trong code là link `*.gradio.live`, là link tạm và đổi khi Space khởi động lại. Nếu chưa đặt `ARTES_GRADIO_URL` trên Netlify, web vẫn trỏ về link cũ.
2. **Khóa bí mật web ↔ worker không khớp** (`ARTES_WORKER_SECRET` khác nhau giữa Next và Netlify). Trước đây lỗi này hiện là "máy chủ đang khởi động hoặc bận", dễ hiểu nhầm. Nay báo đúng là lỗi cấu hình.
3. **Space không có tham số lịch sử đặt tên.** Khi đó lịch sử bị bỏ qua và Artes không nhớ các câu trước. Nay lịch sử được nhúng vào câu hỏi.
4. **Gradio từ chối định dạng lịch sử** (`pairs` hoặc `messages`). Nay tự thử định dạng còn lại một lần.

## Thêm
- `GET /api/artes-chat/health` (chỉ admin): kiểm tra cấu hình và kết nối Gradio theo từng bước (`connect`, `view_api`, `endpoint`, `params`). Không gọi model nên không tốn lượt trả lời. Không trả về khóa bí mật.
- Chỉ báo "Artes sẵn sàng / Artes lỗi" trên thanh tiêu đề, chỉ hiện với admin, làm mới mỗi 30 giây (tính năng từ gradio-chat). Bấm để xem bước lỗi và cảnh báo cấu hình.
- Cảnh báo cấu hình: dùng link mặc định, link `gradio.live`, khóa worker quá ngắn, chạy Netlify mà thiếu `ARTES_WORKER_URL`.

## Sửa
- `enqueue` trả về `queued | not_configured | failed`. Sai khóa bí mật (401) báo `not_configured` thay vì `upstream_unavailable`.
- Gradio không tới được: thử lại một lần sau 3 giây trước khi báo lỗi.
- Lịch sử: khi Space không có tham số lịch sử, nhúng các lượt trước vào câu hỏi (đã kiểm chứng: adapter cũ mất hoàn toàn lịch sử).

## Kiểm chứng
- Test logic thuần (`tests/artes-chat-v3.test.ts`, đăng ký trong `scripts/run-tests.ts`): cảnh báo cấu hình, phân loại worker, điều kiện đổi định dạng lịch sử.
- Chạy adapter thật (`@gradio/client` 2.7.2) với Gradio 6 cục bộ: chẩn đoán OK; link chết báo đúng bước `connect`; lượt có lịch sử nhận đủ ngữ cảnh.
- Typecheck các file adapter và route: không lỗi.

## Chưa kiểm chứng
- Chưa chạy trên Netlify, Supabase và Space thật của bạn. Chưa chạy `next build`.
- Chưa kiểm thử nhánh đổi định dạng `pairs` ↔ `messages` với Space thật (cần Space có tham số lịch sử đặt tên).
- Chỉ báo trạng thái đã kiểm tra logic nhưng chưa xem trên trình duyệt.

## Việc cần làm sau khi deploy
- Đặt `ARTES_GRADIO_URL` bằng link Gradio hiện tại.
- Kiểm tra `ARTES_WORKER_SECRET` giống hệt nhau giữa Netlify (web) và Netlify (worker function), tối thiểu 32 ký tự.
- Đăng nhập bằng tài khoản admin và mở `/api/artes-chat/health` hoặc xem chỉ báo trên thanh tiêu đề.
