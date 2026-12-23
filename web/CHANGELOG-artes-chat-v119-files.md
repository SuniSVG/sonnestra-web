# v119: danh sách file trong chat, tải xuống, và nút "Sửa bằng AI"

## Thay đổi
- Khi câu trả lời của Artes có khối code có tên file (ví dụ `**next.config.mjs**` ngay trên khối code, hoặc ```ts title="x.ts"), chat hiện một danh sách "Tệp trong câu trả lời" ngay dưới câu trả lời đó.
- Mỗi file có nút **Tải xuống** (lưu đúng tên file) và nút **Sửa bằng AI**.
- **Sửa bằng AI**: mở ô nhập yêu cầu, gửi thì tin nhắn gồm yêu cầu và toàn bộ nội dung file hiện tại được gửi ngay vào chat. Artes được yêu cầu trả lại file đã sửa trong khối code có tên file, nên file mới lại xuất hiện trong danh sách.
- File quá dài để gửi trong một tin (giới hạn 8.000 ký tự) thì nút gửi bị khóa và có thông báo.
- Khối code không có tên file vẫn hiển thị như trước, không vào danh sách.

## File
- `lib/artes-chat/files.ts` (mới): nhận diện file, tên tải xuống, dựng yêu cầu sửa.
- `components/artes-chat/chat/MessageFiles.tsx` (mới): danh sách file và các nút.
- `components/artes-chat/chat/MessageList.tsx`, `ArtesChatApp.tsx`: nối danh sách vào tin trợ lý và truyền `send` xuống.
- `components/artes-chat/chat/artes-chat.css`: kiểu dáng danh sách file.
- `tests/artes-files.test.ts`: 6 nhóm kiểm tra (đã đăng ký trong `scripts/run-tests.ts`).

## Giới hạn
- Chỉ nhận diện file từ khối code trong câu trả lời. File không nằm trong khối code (ví dụ file đính kèm) không được hiện.
- Danh sách là theo từng tin trợ lý, chưa có một danh sách gộp cho cả cuộc trò chuyện.
