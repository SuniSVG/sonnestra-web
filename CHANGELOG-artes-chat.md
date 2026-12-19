# Artes Chat (v107)

Giao diện chat kiểu Claude cho Artes, lưu hội thoại trên Supabase. Web chỉ render dữ liệu từ database.

## Phạm vi
Tất cả file có tên mới (`artes-chat`), không ghi đè file nào đang có.

## Thay đổi
- Trang `/artes-chat` (bắt buộc đăng nhập, thêm vào `PROTECTED_PREFIXES` và `matcher` của middleware): sidebar lịch sử nhóm theo ngày, khung chat, panel **Bảng** hiển thị bảng markdown và mã nguồn dài.
- Database (`046_artes_chat.sql`): `artes_conversations`, `artes_messages`, `artes_artifacts`, hàm `artes_allocate_seq`, view `artes_usage_daily`. RLS bật, không có policy (chỉ server đọc/ghi).
- `POST /api/artes/chat`: ghi câu hỏi và tin trợ lý `pending`, đưa vào hàng xử lý, trả 202 ngay.
- Background function `netlify/functions/artes-chat-worker-background.ts`: gọi Gradio (`ARTES_GRADIO_URL`), ghi câu trả lời vào Supabase. Bảo vệ bằng `ARTES_WORKER_SECRET`.
- `GET|PATCH|DELETE /api/artes/conversations/:id`, `GET|POST /api/artes/conversations`: đọc, đổi tên, ghim, xóa mềm.
- Giao diện poll Supabase mỗi 1,2 giây khi có tin đang chờ.
- Cần thêm `katex` vào dependencies bằng `npm i katex`.

## Biến môi trường mới
- `ARTES_GRADIO_URL` (bắt buộc), `ARTES_GRADIO_API_NAME`, `ARTES_GRADIO_HISTORY`, `ARTES_GRADIO_AUTH` (tùy chọn)
- `ARTES_WORKER_URL`, `ARTES_WORKER_SECRET` (production; bỏ trống `ARTES_WORKER_URL` thì chạy trong cùng tiến trình, chỉ dùng khi dev)
- `ARTES_TIMEOUT_MS` (mặc định 240000)

## Cần làm trước khi deploy
- Chạy `supabase/migrations/046_artes_chat.sql`.
- Đặt các biến môi trường ở trên trên Netlify.

## Tests
- `tests/artes-chat.test.ts`. Chưa đăng ký vào `scripts/run-tests.ts`; có thể tự thêm `runArtesChatTests()` nếu muốn.

## Đã biết
- Chưa kiểm thử với Supabase, Netlify và Space Gradio thật.

## Tích hợp và nhân vật Artes (v108)
- Nhân vật Artes nằm trong khung chat, không có widget bay: hình SVG `ArtesCharacter` ở câu chào đầu trang, ở avatar mỗi câu trả lời và ở dòng "đang suy nghĩ". Hình nhân vật lấy màu từ biến theme, tự đổi theo chế độ sáng/tối.
- Persona (`lib/artes-chat/persona.ts`): tên "Artes" và system prompt tiếng Việt. Worker gửi persona vào tham số system của Space nếu Space có tham số đó (`buildPayload` khớp tên có chữ "system" trước khi khớp tin nhắn). Space không có tham số system thì chỉ có tên và hình hiện ra, câu trả lời không mang tính cách.
- Tích hợp vào app: `/artes-chat` được thêm vào `PROTECTED_PREFIXES` và `matcher` của middleware, thêm mục "Chat Artes" vào menu (AppShell, mọi người dùng đã đăng nhập), thêm khóa i18n `nav.artesChat` ở ba ngôn ngữ.
- `katex` được khai báo trong `package.json` (trang đã import `katex/dist/katex.min.css` nhưng thiếu gói, build sẽ lỗi nếu không có).
- `tests/artes-chat.test.ts` được đăng ký trong `scripts/run-tests.ts` (`runArtesChatTests()`), thêm ca cho tham số system.

## Cần làm trước khi deploy (bổ sung)
- Vẫn phải chạy `supabase/migrations/046_artes_chat.sql` và đặt biến môi trường như mục trên.
- Nếu muốn persona hiệu lực, Space Gradio cần có tham số system (kiểm tra bằng `view_api`).
