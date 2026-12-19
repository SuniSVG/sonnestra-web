# Chuyển chat và kịch bản sang Qwen3.5-Omni (v95)

Biểu đồ vẫn dùng Gemini. Nâng cấp prompt đã chuyển từ v94.

- **Chat (`/api/chat`):** gọi Space `Qwen/Qwen3.5-Omni-Offline-Demo`, endpoint `/chat_predict`, chỉ văn bản. Chỉ dẫn hệ thống truyền qua `system_prompt` của Space. Lịch sử gửi dạng tin nhắn `role/content`.
- **Chat, giao diện:** bỏ nút "Suy nghĩ / Nhanh" vì Qwen không có tham số suy nghĩ. Các tham số temperature và top-p vẫn chỉnh được. Top-k cố định 20.
- **Chat, token:** Space không trả về số token nên vẫn là ước tính, nhãn "ước tính".
- **Chat, tự tiếp tục khi hết token:** Space không báo lý do dừng nên cơ chế này không còn kích hoạt. Mã còn trong `ChatStudio.tsx` và cần dọn ở bản sau.
- **Chat, tên model:** `GET /api/chat` chỉ trả `{ ready }`, không lộ model.
- **Kịch bản (VPS v73):** job kịch bản gọi Qwen3.5-Omni, không còn cần khóa Gemini. Nhãn job là `qwen3.5-omni`.
- **Không đổi:** biểu đồ (Gemini), nâng cấp prompt (Qwen, đã đổi ở v94).
