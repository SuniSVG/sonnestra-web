# Artes Chat (v107)

Giao diện chat kiểu Claude cho Artes, lưu hội thoại trên Supabase. Web chỉ render dữ liệu từ database.

## Thay đổi
- Trang `/artes` (bắt buộc đăng nhập, thêm vào `PROTECTED_PREFIXES` và `matcher` của middleware): sidebar lịch sử nhóm theo ngày, khung chat, panel **Bảng** hiển thị bảng markdown và mã nguồn dài.
- Database (`045_artes_chat.sql`): `artes_conversations`, `artes_messages`, `artes_artifacts`, hàm `artes_allocate_seq`, view `artes_usage_daily`. RLS bật, không có policy (chỉ server đọc/ghi).
- `POST /api/artes/chat`: ghi câu hỏi và tin trợ lý `pending`, đưa vào hàng xử lý, trả 202 ngay.
- Background function `netlify/functions/artes-worker-background.ts`: gọi Gradio (`ARTES_GRADIO_URL`), ghi câu trả lời vào Supabase. Bảo vệ bằng `ARTES_WORKER_SECRET`.
- `GET|PATCH|DELETE /api/artes/conversations/:id`, `GET|POST /api/artes/conversations`: đọc, đổi tên, ghim, xóa mềm.
- Giao diện poll Supabase mỗi 1,2 giây khi có tin đang chờ.
- Thêm `katex` vào dependencies (KaTeX cho công thức toán).
- `netlify.toml`: `[functions] directory = "netlify/functions"`.

## Biến môi trường mới
- `ARTES_GRADIO_URL` (bắt buộc), `ARTES_GRADIO_API_NAME`, `ARTES_GRADIO_HISTORY`, `ARTES_GRADIO_AUTH` (tùy chọn)
- `ARTES_WORKER_URL`, `ARTES_WORKER_SECRET` (production; bỏ trống `ARTES_WORKER_URL` thì chạy trong cùng tiến trình, chỉ dùng khi dev)
- `ARTES_TIMEOUT_MS` (mặc định 240000)

## Cần làm trước khi deploy
- Chạy `supabase/migrations/045_artes_chat.sql`.
- Đặt các biến môi trường ở trên trên Netlify.

## Tests
- `tests/artes-chat.test.ts`, đăng ký trong `scripts/run-tests.ts`.

## Đã biết
- `npm test` vẫn dừng ở `validations` (lỗi có sẵn, không thuộc Artes).
- `npm run typecheck` còn 2 lỗi có sẵn ở `app/free-ai-video/page.tsx` (thiếu `components/seo/KeywordLanding`, `config/seo-keywords` trong bản zip).
- Chưa kiểm thử với Supabase, Netlify và Space Gradio thật.
