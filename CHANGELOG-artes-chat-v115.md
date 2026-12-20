# v115: đúng định dạng API của Space Gemma, báo lỗi 404 rõ ràng, thêm công cụ kiểm tra

## Trạng thái lỗi (quan trọng)
- Bản trước (v115 nháp) đổi sang Space ID nhưng lỗi 404 vẫn còn sau khi deploy. Nguyên nhân CHƯA được xác nhận.
- Log: `Could not resolve app config (received status 404 when fetching the app config)`. Với Space ID, `@gradio/client` tra host qua `huggingface.co/api/spaces/<id>/host`. Nếu tra cứu lỗi, thư viện báo `Space ... could not be accessed`, nhưng log không có thông báo này. Vậy URL bị dùng là URL đã được cấu hình trong `ARTES_GRADIO_URL`, không phải Space ID.
- Khả năng cao nhất: `ARTES_GRADIO_URL` trên VPS (`/etc/sonnestra/worker.env`) vẫn là địa chỉ `.hf.space` cũ. Hoặc worker chưa restart sau khi cập nhật.

## Sửa
- Lỗi 404 hoặc "Space không truy cập được" giờ là `not_configured` (500), không còn `upstream_unavailable`. Thông báo ghi rõ URL đang dùng.
- Phân loại lỗi tách thành hàm `connectErrorCode` (có test).
- Script kiểm tra chạy trên VPS: `npm run artes-check` (trong thư mục `src` của VPS). Script in `ARTES_GRADIO_URL` đang dùng, trạng thái Space trên Hugging Face (RUNNING/PAUSED/lỗi build) và kết quả `Client.connect` giống worker. Không in token. Tùy chọn `HF_TOKEN=hf_... npm run artes-check` cho Space riêng tư.
- Phiên bản: web `0.3.1`, VPS `0.11.1`.

## Đã có từ bản nháp
- Mặc định là Space ID `huggingface-projects/gemma-3-12b-it`. `@gradio/client` tự tra host.
- Ô `message` đa phương tiện nhận `{text, files: []}`. Ô văn bản thường vẫn nhận chuỗi.
- `extractReply` đọc thêm kết quả dạng `{text}` và `{response}`.
- `hostOf` (health) hiển thị Space ID nguyên vẹn.

## Kiểm chứng
- Test Artes pass, gồm test phân loại lỗi 404, payload đa phương tiện và hai dạng kết quả.
- Typecheck sạch cho web, VPS và script kiểm tra.

## Chưa kiểm chứng
- Môi trường build không truy cập được Hugging Face nên chưa gọi Space thật. Không kết luận được nguyên nhân 404 từ đây. Cần kết quả `npm run artes-check` trên VPS.
- Cấu trúc JSON của `view_api` (đặc biệt `python_type` để nhận dạng ô đa phương tiện) suy ra từ tài liệu, chưa đối chiếu với dữ liệu thật.

## Việc cần làm trên VPS (theo thứ tự)
1. `grep ARTES_GRADIO_URL /etc/sonnestra/worker.env`. Nếu còn `.hf.space` hoặc `gradio.live`, xóa dòng đó hoặc đổi thành `ARTES_GRADIO_URL=huggingface-projects/gemma-3-12b-it`.
2. Chạy `cd <thư mục src của VPS> && npm run artes-check`, rồi gửi kết quả cho tôi.
3. `sudo systemctl restart sonnestra-artes-worker`, sau đó gửi thử một tin.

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
