# v115: sửa kết nối Space Gemma (404) và đúng định dạng API của Space

## Nguyên nhân lỗi "Máy chủ Artes đang khởi động hoặc bận"
Log VPS: `Could not resolve app config (received status 404 when fetching the app config)`.
- Cấu hình v114 đoán địa chỉ `https://huggingface-projects-gemma-3-12b-it.hf.space`. Địa chỉ này không phục vụ app Gradio nào.
- Thông báo lỗi kiểu "bận" làm người dùng tưởng là tạm thời, trong khi đây là lỗi cấu hình.

## Đối chiếu với API thật của Space (trang "Use via API")
- Endpoint là `/run` (không phải `/chat`). Chỉ có một endpoint, nên tự chọn đúng.
- Tham số: `message` là dict `{text, files}`, `system_prompt` (mặc định "You are a helpful assistant."), `max_new_tokens` (mặc định 700). Không có tham số lịch sử.
- Trả về một phần tử kiểu `str | float | bool | list | dict`.

## Sửa
- Mặc định đổi sang Space ID `huggingface-projects/gemma-3-12b-it`. `@gradio/client` tự tra đúng host, không đoán nữa.
- `buildPayload`: ô `message` đa phương tiện nhận `{text, files: []}` thay vì chuỗi thô. Ô văn bản thường vẫn nhận chuỗi.
- `extractReply`: đọc thêm kết quả dạng `{text}` và `{response}`.
- `hostOf` (health): hiển thị Space ID nguyên vẹn thay vì báo "URL không hợp lệ".
- `ARTES_GRADIO_URL` nay nhận cả `owner/space` lẫn URL đầy đủ.

## Kiểm chứng
- Test Artes pass, gồm test mới cho payload đa phương tiện, `system_prompt`, `max_new_tokens` và hai dạng kết quả.
- Typecheck sạch cho web và VPS.

## Chưa kiểm chứng
- Không truy cập được Hugging Face từ môi trường build, nên chưa gọi Space thật. Cấu trúc `view_api` (đặc biệt `python_type` để nhận dạng ô đa phương tiện) suy ra từ tài liệu, chưa đối chiếu với JSON thật.
- Kết quả trả về có thể là `dict` với cấu trúc khác. Nếu gặp, `extractReply` sẽ báo `upstream_schema` kèm thông tin lỗi.

## Việc cần làm sau khi deploy
1. Restart worker: `sudo systemctl restart sonnestra-artes-worker`.
2. Mở `/api/artes-chat/health` (admin): bước `params` phải có `message` và `system_prompt`.
3. Gửi thử một tin. Nếu lỗi `upstream_schema`, gửi kết quả `view_api` cho tôi để chỉnh.
4. Nếu ô đa phương tiện vẫn bị từ chối, đổi sang cách truyền chuỗi (xem `isMultimodalParam`).
