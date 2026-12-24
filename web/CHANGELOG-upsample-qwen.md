# Nâng cấp prompt bằng Qwen3.5-Omni (v94)

- Nhãn, tooltip và chú thích ở trang Tạo video/ảnh đổi từ "Gemini" sang "Qwen3.5-Omni", song ngữ.
- Thông báo rơi về prompt gốc đổi thành "dịch vụ không khả dụng" thay vì "khóa Gemini hết quota". Hoàn 1 token vẫn như cũ.
- Backend (VPS v72) gọi Space `Qwen/Qwen3.5-Omni-Offline-Demo`. Web không cần đổi API.
- Chưa đổi: kịch bản (`gemini-flash-lite`) và biểu đồ vẫn dùng Gemini. Chat tab `/chat` vẫn dùng MiniCPM.
