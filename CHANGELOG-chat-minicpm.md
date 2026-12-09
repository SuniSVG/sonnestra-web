# Chat quay lại MiniCPM

- Tab Chat đổi lại từ Qwen3.5-Omni sang `openbmb/MiniCPM5-15B-A2.5B-Demo`, endpoint `/predict` (đọc từ `CHAT_ENDPOINT`).
- Khi kết nối Space bị đứt giữa chừng (`Connection errored out`), route tự thử lại tối đa 3 lần.
- Tên tham số gửi lên Space nằm trong `buildMinicpmPayload`. Cần đối chiếu với `/gradio_api/info` của Space trước khi deploy.
