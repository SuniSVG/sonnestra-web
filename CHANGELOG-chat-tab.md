# Tab Chat (v89)

- Thêm mục "Chat" cuối menu điều hướng (thanh bên và menu điện thoại), trang `/chat`. Chỉ dùng được khi đã đăng nhập.
- Route `/api/chat` (GET: trạng thái, POST: stream trả lời). Yêu cầu đăng nhập.
- Mặc định gọi endpoint `/predict` của Hugging Face Space `openbmb/MiniCPM5-15B-A2.5B-Demo` qua `@gradio/client`. `CHAT_BACKEND=modelbest` để gọi trực tiếp API ModelBest.
- Tự ước tính token bằng bộ đếm viết trong dự án (`lib/chat/tokenCounter.ts`), không dùng tokenizer của model: prompt, phần suy nghĩ, phần trả lời, tổng, tok/s, TTFT, thời gian.
- Bỏ bộ chọn model khỏi giao diện.
- Giao diện mới: màn hình trống có gợi ý, avatar, khối suy nghĩ thu gọn có số token, nút sao chép, tạo lại, thử lại khi lỗi, bộ đếm ký tự, thống kê token của phiên, chế độ Suy nghĩ/Nhanh, cài đặt temperature và top-p.
- Markdown và công thức toán (react-markdown, remark-gfm, remark-math, rehype-katex). Không render HTML thô.
- Thêm khóa i18n `nav.chat`. `/chat` nằm trong danh sách trang cần đăng nhập của middleware.
- Chưa trừ token của người dùng cho lượt chat.
