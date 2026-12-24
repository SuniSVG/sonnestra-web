# Chat v90

- Ẩn tên model nền và nhà cung cấp: `GET /api/chat` chỉ trả về trạng thái sẵn sàng, sự kiện `usage` không còn trường `model`.
- Chỉ dẫn hệ thống (system prompt) do người dùng tự chỉnh, lưu trong bảng `chat_settings` (migration `035_chat_settings.sql`), kèm temperature, top-p và chế độ suy nghĩ. Để trống thì dùng chỉ dẫn mặc định.
- API mới `GET/PUT /api/chat/settings` (xác thực, giới hạn 30 lần lưu mỗi phút, kiểm tra dữ liệu bằng zod, chỉ nhận các trường đã biết).
- Chỉ dẫn được đọc phía server, không nhận từ trình duyệt. Endpoint Hugging Face Space không có vai trò system nên chỉ dẫn được đưa vào như cặp hội thoại đầu tiên.
- Đo token trực tiếp khi gõ: số token của ô nhập và toàn bộ ngữ cảnh sẽ gửi đi, cập nhật theo từng ký tự.
- Mỗi lượt ghi rõ nguồn số đo: "ước tính" (bộ đếm trong dự án) hoặc "đo bởi API" (khi dùng chế độ `modelbest`).
- Test mới: `tests/chat-settings.test.ts`.
- Chạy migration `035_chat_settings.sql` trên Supabase trước khi deploy.

## v93
- Hết token giữa chừng (Space: suy nghĩ kết thúc không có câu trả lời, hoặc lỗi giới hạn token; ModelBest: `finish_reason = length`) thì server báo `truncated`.
- Client tự gửi lượt tiếp tục ẩn ("Continue.") với phần đã sinh làm ngữ cảnh. Nội dung mới nối vào cùng khung trả lời, không hiện thông báo lỗi. Tối đa 3 lần tự tiếp tục mỗi lượt.
- Lịch sử gửi lại cho phần trả lời dài tới 120.000 ký tự để không mất nội dung khi tiếp tục.
