# Tab Chat (v89)

- Thêm mục "Chat" cuối menu điều hướng (thanh bên và menu điện thoại), trang `/chat`.
- Route `/api/chat` (GET: danh sách model, POST: stream trả lời). Yêu cầu đăng nhập.
- Mặc định gọi endpoint `/predict` của Hugging Face Space `openbmb/MiniCPM5-15B-A2.5B-Demo` qua `@gradio/client`. Chọn `CHAT_BACKEND=modelbest` để gọi trực tiếp API ModelBest.
- Chọn model, bật/tắt thinking, temperature, top-p, nút dừng, hiển thị quá trình suy nghĩ.
- Đo thời gian (TTFT, tổng thời gian). Số token chỉ có ở chế độ `modelbest`, vì Space không trả số token.
- Markdown và công thức toán (react-markdown, remark-gfm, remark-math, rehype-katex). Không render HTML thô.
- Thêm khóa i18n `nav.chat`. `/chat` nằm trong danh sách trang cần đăng nhập của middleware.
- Chưa trừ token của người dùng cho lượt chat.
