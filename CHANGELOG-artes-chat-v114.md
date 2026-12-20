# v114: Artes 1.0 chạy trên Gemma 3 12B (Hugging Face), sửa lỗi và tối ưu

## Thay đổi
- Space mặc định là `huggingface-projects/gemma-3-12b-it` (`https://huggingface-projects-gemma-3-12b-it.hf.space`). Đây là cấu hình tạm, sẽ thay khi nâng cấp model.
- Persona đổi thành **Artes 1.0 của SONNESTRA**: tên, câu chào và system prompt. System prompt được rút gọn để phù hợp với model Gemma.
- Chẩn đoán (`/api/artes-chat/health`, chỉ admin): báo rõ khi Space không có tham số system. Lúc đó persona không được áp dụng, nhưng chat vẫn trả lời bình thường nên dễ bị bỏ sót nếu không có cảnh báo này.
- Bỏ cảnh báo "đang dùng link mặc định" vì link mặc định nay là Space ổn định. Vẫn giữ cảnh báo khi dùng link `*.gradio.live`.

## Token Hugging Face
- Dùng chung kho `provider_keys` đã có (cùng kho với tạo ảnh/video, xoay vòng và nghỉ khi hết quota). Không có biến môi trường mới.
- Web không có kho này nên gọi ẩn danh như trước. VPS mới là nơi lấy token (xem changelog worker v0.11).

## Giữ nguyên
- Lõi adapter Gradio: tự đọc `view_api`, tự ghép tham số theo tên. Đổi model chỉ cần đổi `ARTES_GRADIO_URL`.
- Toàn bộ UI, Supabase, luồng pending/streaming, huấn luyện và các tính năng khác.

## Sửa
- Lỗi lưu artifact: nếu `saveArtifacts` lỗi sau khi câu trả lời đã ghi thành công, trước đây sự kiện huấn luyện bị bỏ và log ghi nhầm là lỗi `internal`. Nay lỗi artifact được cách ly, tin vẫn là `complete` và sự kiện huấn luyện vẫn được gửi.

## Kiểm chứng
- Typecheck sạch cho `lib/artes-chat`, `config/artes-chat.ts` và các test Artes.
- Test Artes (`artes-chat`, `artes-chat-v2`, `artes-chat-v3`) pass toàn bộ.
- `@gradio/client` 2.7.2: xác nhận `token` là tên hợp lệ cho token (`hf_token` chỉ là alias cũ).

## Chưa kiểm chứng
- Không gọi được tới `huggingface.co` từ môi trường kiểm thử, nên chưa xác nhận: tên endpoint thật của Space Gemma, và Space có tham số system hay không. Adapter tự đọc schema lúc chạy, nhưng cần mở `/api/artes-chat/health` trên môi trường thật để xem `systemParam`.
- Chưa chạy trên Netlify, Supabase và VPS thật. Chưa chạy `next build`.
- Typecheck sạch cho web (`lib/artes-chat`, `config`) và VPS (`artes-worker/main.ts`, `lib/artes-chat`, `worker/hf-pool.ts`).

## Việc cần làm sau khi deploy
- Mở `/api/artes-chat/health` bằng tài khoản admin. Nếu thấy cảnh báo "không có tham số system", persona sẽ không có hiệu lực. Khi đó cần đổi sang Space khác có ô system prompt, hoặc tạm chấp nhận.
- Nếu Space báo lỗi quota: kiểm tra kho token trên VPS (`npm run keys`). Artes dùng cùng kho với tạo ảnh.
