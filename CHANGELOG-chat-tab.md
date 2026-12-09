# Tab Chat (v89)

- Thêm mục "Chat" cuối menu điều hướng (thanh bên và menu điện thoại), trang `/chat`.
- Route `/api/chat` (GET: danh sách model, POST: stream trả lời) proxy tới API tương thích OpenAI của ModelBest. Khóa API chỉ nằm trên máy chủ. Yêu cầu đăng nhập.
- Chọn model, bật/tắt thinking, temperature, top-p, nút dừng, hiển thị quá trình suy nghĩ.
- Đo token: vào, ra, tổng cho từng tin nhắn (cùng tok/s, TTFT, thời gian) và tổng token của phiên.
- Markdown và công thức toán (react-markdown, remark-gfm, remark-math, rehype-katex). Không render HTML thô.
- Thêm khóa i18n `nav.chat`. `/chat` nằm trong danh sách trang cần đăng nhập của middleware.
- Chưa trừ token của người dùng cho lượt chat (xem README, mục Chat).
