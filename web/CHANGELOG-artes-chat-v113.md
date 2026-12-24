# v113: worker VPS tự quét Supabase (không còn gọi qua Netlify/Cloudflare)

## Thay đổi
- `ARTES_WORKER_POLL=true` trên Netlify: web chỉ ghi tin `pending` vào Supabase rồi trả 202. Không gọi worker nào, nên không còn đi qua Cloudflare hay nginx.
- Worker trên VPS (`artes-worker/main.ts`) quét `artes_messages` mỗi `ARTES_POLL_MS` (mặc định 3000 ms), lấy tin `assistant` đang `pending` trong 15 phút gần nhất, rồi gọi `runJob`.
- `runJob` vẫn claim bằng UPDATE có điều kiện nên không xử lý trùng, kể cả khi quét nhiều lần.
- `listPendingAssistantIds` (repo) là truy vấn mới. Mỗi lượt quét có timeout 15 giây để không bị treo.

## Biến mới
- Netlify: `ARTES_WORKER_POLL=true`.
- VPS: `ARTES_POLL_MS` (tùy chọn).

## Giữ nguyên
- Endpoint `POST /` của worker vẫn còn để tương thích. Có thể bỏ sau khi chắc chắn không còn dùng.
- Function Netlify `artes-chat-worker-background` không còn được gọi khi bật chế độ quét.

## Đã kiểm chứng
- Web typecheck sạch.
- VPS typecheck sạch. Test artes-log 18/18 pass.
- Worker chạy liên tục khi Supabase không tới được: ghi log lỗi, không thoát, lượt sau vẫn được thử lại.

## Chưa kiểm chứng
- Chưa chạy trên Supabase thật. Cần kiểm tra một tin thật: tin `pending` có chuyển sang `complete` với nội dung không.
