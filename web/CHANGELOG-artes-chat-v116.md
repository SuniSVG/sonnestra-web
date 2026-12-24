# v116: Artes chat ưu tiên Gemini API, chuỗi model dự phòng

## Thay đổi
- Mặc định chat Artes gọi Gemini API thay cho Space Gradio (Gemma 3 12B). Chuỗi thử theo thứ tự:
  `gemini-4-neon` → `gemini-4-heli` → `gemini-4-hydro` → `gemini-3.5-flash-lite` → `gemma-3-27b-it`.
- Đổi chuỗi bằng `ARTES_GEMINI_MODELS` (cách nhau bằng dấu phẩy), không cần sửa code.
- Model trả 404 (không có hoặc chưa bật) bị bỏ qua và chuyển sang model sau.
- Trong một model: hết quota (429) thì đổi khóa khác. Quota tính theo từng model, nên khóa hết quota ở model này vẫn dùng được ở model khác.
- Khóa bị từ chối (401, hoặc "API key not valid") được bỏ qua trong lượt này. Trên VPS khóa đó được ghi nhận nghỉ 24 giờ trong kho `provider_keys`.
- Gemma không nhận system instruction qua Gemini API, nên hệ thống tự ghép system prompt vào tin nhắn đầu.
- Quay lại Space cũ: `ARTES_CHAT_PROVIDER=gradio`. Luồng Gradio và token HF vẫn còn nguyên.

## Biến môi trường
- `ARTES_CHAT_PROVIDER`: `gemini` (mặc định) hoặc `gradio`.
- `ARTES_GEMINI_MODELS`: chuỗi model. Bỏ trống thì dùng mặc định.
- `GEMINI_API_KEY` (web): một hoặc nhiều khóa, cách nhau bằng dấu phẩy hoặc xuống dòng. Trên VPS thì dùng kho `provider_keys` như trước.

## Kiểm thử
- `tests/artes-gemini-chain.test.ts`: 12 nhóm kiểm tra (thứ tự model, 404, 429 đổi khóa, 401, Gemma, lỗi không lộ khóa, không có khóa).

## Lưu ý
- Tên `gemini-4-neon`, `gemini-4-heli`, `gemini-4-hydro` là tên đặt theo yêu cầu. Cần đối chiếu với tên thật trong danh sách model của Google trước khi dùng, xem hướng dẫn kèm theo. Tên sai sẽ bị bỏ qua tự động, chuỗi vẫn chạy tiếp.
