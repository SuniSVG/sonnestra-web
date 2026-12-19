# Artes Chat — module tích hợp

Giao diện chat kiểu Claude cho Artes (sidebar lịch sử, khung chat, panel **Bảng**),
database lưu hội thoại, và API gọi chatbot Gradio.

## Nội dung

| Đường dẫn | Vai trò |
|---|---|
| `supabase/migrations/046_artes_chat.sql` | Bảng `artes_conversations`, `artes_messages`, `artes_artifacts`, hàm `artes_allocate_seq`, view `artes_usage_daily`, RLS |
| `config/artes-chat.ts` | Cấu hình server (đọc biến môi trường, chỉ dùng trên server) |
| `lib/artes-chat/limits.ts` | Giới hạn dùng chung client và server |
| `lib/artes-chat/gradio.ts` | Adapter gọi Gradio: đọc schema, dựng payload, đọc câu trả lời |
| `lib/artes-chat/job.ts` | Xử lý một tin đang chờ: gọi Gradio, ghi câu trả lời vào Supabase |
| `lib/artes-chat/enqueue.ts` | Đưa tin vào hàng xử lý (background function) |
| `netlify/functions/artes-chat-worker-background.ts` | Background function: kiểm khóa bí mật rồi chạy `runJob` |
| `lib/artes-chat/status.ts`, `secret.ts` | Trạng thái đang chờ, so sánh khóa bí mật |
| `lib/artes-chat/repo.ts` | Truy vấn database, luôn lọc theo `user_id` |
| `lib/artes-chat/artifacts.ts` | Tách khối code dài và bảng markdown cho panel Bảng |
| `lib/artes-chat/validate.ts`, `errors.ts`, `http.ts`, `rate-limit.ts`, `grouping.ts`, `title.ts` | Hỗ trợ API và giao diện |
| `lib/artes-chat/client.ts` | Gọi API ở trình duyệt (không còn SSE) |
| `app/api/artes-chat/chat/route.ts` | POST: ghi câu hỏi, tạo tin trợ lý `pending`, đưa vào hàng, trả 202 |
| `app/api/artes-chat/conversations/route.ts` | GET danh sách (tìm kiếm), POST tạo mới |
| `app/api/artes-chat/conversations/[id]/route.ts` | GET chi tiết, PATCH đổi tên/ghim/lưu trữ, DELETE xóa mềm |
| `app/artes-chat/page.tsx` | Trang chat |
| `components/artes-chat/chat/*` | Giao diện (ArtesChatApp, Sidebar, MessageList, Composer, PanelBang, ArtesMarkdown) |
| `components/artes-chat/chat/artes-chat.css` | Style, tiền tố `ac-`, không ảnh hưởng phần còn lại của site |
| `tests/artes-chat.test.ts` | 13 test cho logic thuần |
| `scripts/artes-chat-probe.sh` | Đọc API của Space Gradio để kiểm tra cấu hình |
| `docs/artes-screens/` | Ảnh chụp trình duyệt (trang trống, đang chờ, đã có bảng) |

## Kiến trúc: web chỉ render, Supabase giữ mọi thứ

```
Trình duyệt ──POST /api/artes/chat──▶ Next API: ghi câu hỏi + tin trợ lý "pending" vào Supabase
     ▲                                  │ 202 ngay
     │                                  ▼
     │                        Netlify background function (artes-worker-background)
     │                                  │ runJob: gọi Gradio, ghi câu trả lời
     │                                  ▼
     └──── GET /api/artes/conversations/:id ◀──── Supabase (artes_messages, artes_artifacts)
           (poll 1.2s khi có tin pending)
```

- Mọi câu hỏi và câu trả lời được lưu trong Supabase ngay khi phát sinh, kể cả khi lỗi. Tải lại trang, mở trên thiết bị khác vẫn thấy đủ.
- Web không giữ hội thoại trong bộ nhớ và không chờ Gradio. Giới hạn 10–26 giây của Netlify không còn áp dụng cho việc gọi Gradio, vì background function chạy tối đa 15 phút.
- Worker chỉ nhận `assistantId` và khóa bí mật (`x-artes-secret`). Nó đọc nội dung câu hỏi từ database, không tin dữ liệu từ request.
- Chiếm công việc là một lệnh UPDATE có điều kiện `status = 'pending'`, nên nếu có chạy trùng thì chỉ một worker xử lý.
- Tin kẹt ở `pending` hoặc `streaming` quá 5 phút được hiển thị là lỗi `upstream_timeout` để người dùng thử lại.
- Không có nút dừng: câu trả lời luôn được hoàn tất và lưu. Muốn hủy giữa chừng cần thêm trạng thái `cancelled` và cho worker kiểm tra trước khi ghi.

## Tích hợp vào dự án

1. **Database**: chạy `046_artes_chat.sql` trong Supabase SQL Editor. Sau đó kiểm tra role `service_role` vẫn gọi được `artes_allocate_seq` (Supabase mặc định cấp quyền này).
2. **Biến môi trường** (Netlify hoặc `.env.local`):
   - `ARTES_GRADIO_URL` — ví dụ `https://9e5f92fc70ba734265.gradio.live` (bắt buộc)
   - `ARTES_GRADIO_API_NAME` — tên endpoint nếu không muốn tự chọn (tùy chọn)
   - `ARTES_GRADIO_HISTORY` — `pairs` nếu endpoint có tham số `history` tên rõ ràng
   - `ARTES_GRADIO_AUTH` — `user:pass` nếu link được bảo vệ (tùy chọn)
   - `ARTES_TIMEOUT_MS` — ngân sách chờ Gradio, mặc định 240000
   - `ARTES_WORKER_URL` — `https://<site>/.netlify/functions/artes-chat-worker-background` (production). Bỏ trống thì chạy trong cùng tiến trình (chỉ nên dùng khi dev)
   - `ARTES_WORKER_SECRET` — khóa bí mật ≥ 32 ký tự, đặt giống nhau cho web và worker. Bắt buộc khi có `ARTES_WORKER_URL`
3. **Netlify**: functions mặc định nằm ở `netlify/functions` (đã đúng với cấu hình hiện tại, không cần sửa `netlify.toml`).
: thêm `/artes-chat` vào danh sách trang yêu cầu đăng nhập (giống `/chat`).
4. **Layout gốc**: nếu layout có Navbar, ẩn nó trên `/artes-chat`. Trang chat là `position: fixed` và phủ toàn màn hình.
5. **KaTeX**: chạy `npm i katex` (tạo thay đổi trong package.json và lock file).
6. Copy các thư mục trong zip vào gốc dự án, giữ nguyên đường dẫn. Các file này đều có tên mới nên không ghi đè file nào đang chạy.

## Kiểm tra cấu hình Space

```bash
./scripts/artes-chat-probe.sh https://9e5f92fc70ba734265.gradio.live
```

Kết quả cho biết endpoint và tên tham số. Adapter chọn endpoint theo thứ tự: `ARTES_GRADIO_API_NAME`, rồi `/chat`, rồi tên có chữ "chat", rồi endpoint đầu tiên. Tham số khớp theo tên có chữ `message`, `prompt`, `input`, `query`, `text`, hoặc `history`/`conversation`/`context`. Tham số không khớp và không có mặc định sẽ báo lỗi `upstream_schema` kèm tên tham số.

## Database

```
auth.users 1─┬─* artes_conversations 1─* artes_messages 1─* ...
             │                        │
             │                        └─ parent_id (tin trợ lý → tin người dùng)
             │                        └─ status: pending|streaming|complete|stopped|truncated|error|superseded
             └─* artes_artifacts (kind: code|table, gắn message_id)
```

- `artes_conversations.message_seq` cấp số thứ tự tin nhắn nguyên tử, kiểm tra quyền sở hữu trong cùng câu lệnh.
- `artes_messages.seq` là duy nhất trong mỗi hội thoại.
- Tạo lại câu trả lời đánh dấu tin cũ là `superseded`, không xóa, để giữ lịch sử.
- Xóa hội thoại là xóa mềm (`deleted_at`). Xóa tài khoản cascade xóa toàn bộ.
- RLS bật, không có policy: chỉ server đọc/ghi, đúng quy ước các bảng khác của dự án.
- Chi phí: `artes_usage_daily` tổng hợp theo người dùng và ngày. Chỉ admin đọc.

## API

- `POST /api/artes/chat` — body `{ conversationId?, message }` hoặc `{ conversationId, regenerate: true }`. Trả 202 ngay; kết quả đọc qua GET.
- `GET /api/artes/conversations?q=&archived=0|1&limit=` — danh sách, tìm theo tiêu đề và nội dung.
- `POST /api/artes/conversations` — tạo hội thoại rỗng.
- `GET|PATCH|DELETE /api/artes/conversations/:id` — chi tiết kèm tin và bảng; đổi tên, ghim, lưu trữ; xóa mềm.

Lỗi trả về dạng `{ error: { code, message } }` với mã cố định (`unauthorized`, `rate_limited`, `upstream_timeout`, ...). Thông điệp đã được dịch sang tiếng Việt và không lộ chi tiết nội bộ.

## Đã kiểm chứng

- Migration chạy được trên PostgreSQL 16. Đã thử: cấp seq, chặn người không sở hữu, chặn hội thoại đã xóa, ràng buộc unique/role/status, RLS, quyền của anon/authenticated, cascade khi xóa tài khoản.
- Adapter Gradio với Gradio thật (cục bộ): gọi được, đọc được câu trả lời dạng chuỗi và bảng markdown. Lịch sử từ DB đi đúng vào tham số có tên.
- Luồng mới: trang demo mô phỏng pending → hoàn tất, chụp ảnh trạng thái đang chờ và đã xong.
- Handler worker: từ chối khóa sai (401), id sai (400), JSON hỏng (400).
- Claim công việc trên PostgreSQL: lần đầu nhận, lần hai không (atomic).
- Lỗi đã tìm và sửa trong quá trình kiểm thử:
  - Chia sẻ session Gradio giữa người dùng làm lộ hội thoại. Đã sửa: mỗi lượt một session.
  - Component phía client import `process.env` làm sập trang. Đã tách phần giới hạn dùng chung.
  - Placeholder của tin trợ lý không được cập nhật khi nhận sự kiện `meta`. Đã sửa.
  - Quy tắc reset `button` làm mất nền nút gửi và chip gợi ý. Đã sửa.
- Giao diện đã chụp ảnh trên Chromium headless (desktop và mobile) với API giả lập. Ảnh trong `docs/artes-screens/`.
- Typecheck: không có lỗi trong code mới.

## Chưa làm / giới hạn đã biết

- **Chưa kiểm thử với Supabase thật, Netlify thật, và Space thật của bạn.** Space `9e5f92fc70ba734265.gradio.live` không truy cập được từ môi trường kiểm thử. Hãy chạy `scripts/artes-chat-probe.sh` và gửi kết quả.
- Đính kèm ảnh/âm thanh chưa có. Bảng dữ liệu đã thiết kế nhưng chưa có upload.
- Gradio không stream từng chữ ở chế độ này. Trình duyệt chỉ thấy câu trả lời khi xong (poll mỗi 1.2 giây).
- Chưa kiểm thử background function trên Netlify thật: đã kiểm tra handler (từ chối khóa sai, id sai), chưa kiểm tra việc Netlify gọi và giới hạn thời gian.
- Chưa kiểm thử toàn bộ đường với PostgREST/Supabase thật: logic claim đã kiểm trên PostgreSQL, các truy vấn Supabase JS chưa chạy thật.
- Rate limit đếm trong bộ nhớ của từng instance serverless, chỉ là lớp bảo vệ cơ bản.
- Không có nút dừng (xem phần kiến trúc).
- Chỉ có giao diện sáng và tối theo hệ điều hành. Chưa có chuyển theme thủ công.
