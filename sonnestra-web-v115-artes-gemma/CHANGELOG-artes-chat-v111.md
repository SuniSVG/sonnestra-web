# v111: không còn tin kẹt "đang suy nghĩ", mở rộng khung chat

## Sửa
- `runJob` luôn kết thúc ở trạng thái cuối. Trước đây, nếu đọc job hoặc nhận việc lỗi, tin trợ lý kẹt ở `pending` tới 5 phút. Nay lỗi bất ngờ chuyển tin sang `error` (`internal`) ngay, và chỉ khi tin vẫn đang chờ (`markFailedIfInflight`).
- Kết nối tới Space Gradio có timeout 60 giây. Space đang ngủ hoặc treo không còn giữ worker vô hạn.

## Giao diện
- Dòng "đang suy nghĩ" hiện số giây đã chờ. Sau 60 giây có gợi ý bấm Dừng rồi thử lại.
- Sidebar rộng 268px → 300px, khung chat 760px → 1020px, ô nhập cùng độ rộng, bong bóng tin người dùng 560px → 720px.

## Kiểm chứng
- Test định dạng thời gian chờ (`tests/artes-chat-v3.test.ts`) pass.
- Kết nối và nhúng lịch sử vẫn đúng với Gradio 6 cục bộ sau khi thêm timeout.
- Typecheck các module server không lỗi (trừ lỗi thiếu thư viện Supabase do môi trường kiểm thử không cài).

## Chưa kiểm chứng
- Chưa chạy trên Netlify và Supabase thật. Chưa xem giao diện mới trên trình duyệt.
- Nguyên nhân gốc của ảnh chụp (tin kẹt) chưa xác định được chắc chắn từ phía client: dữ liệu client chỉ cho thấy server chưa ghi kết quả. Nếu vẫn kẹt sau bản này, kiểm tra log worker trên Netlify (`[artes/job]`, `[artes/worker]`) và `/api/artes-chat/health`.
