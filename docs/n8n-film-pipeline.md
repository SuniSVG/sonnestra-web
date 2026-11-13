# Dựng phim lookbook bằng n8n

Video của node **Tạo video** trong lookbook do n8n dựng. Worker VPS chỉ dựng ảnh. Phim được upload thẳng lên VPS qua dịch vụ ingest, còn web chỉ nhận trạng thái qua callback.

## 1. Biến môi trường
| Nơi | Biến | Ghi chú |
|---|---|---|
| Netlify (web) | `N8N_FILM_WEBHOOK_URL` | Production URL của webhook n8n |
| Netlify (web) | `N8N_WEBHOOK_SECRET` | ≥ 32 ký tự |
| VPS (`/etc/sonnestra/worker.env`) | `N8N_WEBHOOK_SECRET` | Giống hệt web và n8n |
| VPS | `LOOKBOOK_VIDEO_ENGINE` | `n8n` (mặc định). `wan` chỉ để dự phòng |
| n8n | `N8N_WEBHOOK_SECRET` | Giống hệt web và VPS |

Migration cần chạy trên Supabase: `020`, `021`, `022`.

## 2. Phí dựng phim
- Tạo lookbook chỉ trừ token ảnh.
- Bấm **Dựng phim** trừ token video (5 giây = 10 token, 10 giây = 20 token mỗi look).
- Phim lỗi thì hoàn đúng số đã trừ (một lần, gọi lại không hoàn thêm).
- Yêu cầu treo quá 20 phút không có kết quả: có thể gửi lại. Không bị trừ hai lần.

## 3. Chữ ký HMAC
Mọi thông điệp có hai header `x-sonnestra-timestamp` (Unix seconds) và `x-sonnestra-signature` (HMAC-SHA256 hex). Chữ ký tính trên chuỗi `"<timestamp>.<phần ký>"`, khác nhau theo từng chiều:

- **Web → n8n** (`POST` tới `N8N_FILM_WEBHOOK_URL`): phần ký là body JSON thô.
- **n8n → VPS** (upload phim, xem mục 5): phần ký là `"POST <path>.<sha256 của body>"`.
- **n8n → web** (callback): phần ký là body JSON thô.

Bên nhận từ chối nếu lệch thời gian quá 300 giây.

## 4. Web gửi sang n8n
```json
{
  "event": "lookbook.film.requested",
  "jobId": "uuid",
  "callbackUrl": "https://ten-mien.com/api/webhooks/n8n",
  "brief": {
    "prompt": "string",
    "aspectRatio": "9:16",
    "style": "string | null",
    "outfits": ["..."],
    "videoNodes": [{ "nodeId": "video-1", "duration": "5s", "resolution": "720p", "motion": "" }]
  },
  "stills": [{ "nodeId": "look", "kind": "look", "outfit": "string", "url": "https://media/...?md5=...&expires=..." }]
}
```
Link ảnh hết hạn sau 10 phút. n8n tải ảnh ngay khi nhận yêu cầu.

## 5. n8n upload phim lên VPS
Với mỗi clip đã dựng, n8n gọi:

```
POST https://media.ten-mien.com/ingest/films/<jobId>/<nodeId>/<index>
Content-Type: video/mp4
x-sonnestra-timestamp: <unix seconds>
x-sonnestra-content-sha256: <sha256 hex của body>
x-sonnestra-signature: HMAC_SHA256(secret, "<timestamp>.POST /films/<jobId>/<nodeId>/<index>.<sha256>")
Body: file mp4 thô
```

- `index` từ 1 đến 12. Chỉ nhận khi job có yêu cầu dựng phim (`queued` hoặc `running`).
- Body phải là MP4 (có chữ `ftyp` ở byte 4), tối đa 300 MB.
- Thành công trả `201 {"file": "<jobId>_film-<nodeId>-<index>.mp4", "bytes": N}`. Dùng đúng giá trị `file` này trong callback.
- Lỗi: `401` sai chữ ký hoặc lệch giờ, `400` sha không khớp, `415` không phải mp4, `404` job chưa yêu cầu dựng phim, `413` quá lớn.

## 6. n8n gọi về web (`POST` tới `callbackUrl`)
Ký theo mục 3. Body:
```json
{
  "jobId": "uuid",
  "status": "running | done | failed",
  "videos": [{ "nodeId": "video-1", "outfit": "string", "file": "<jobId>_film-video-1-1.mp4", "durationSec": 5 }],
  "error": "string (khi failed)"
}
```
`failed` kích hoạt hoàn token. Callback gửi lại nhiều lần thì an toàn.

## 7. Các node trong workflow n8n
1. **Webhook** (POST, Respond: Immediately) nhận yêu cầu.
2. **Code**: kiểm tra chữ ký HMAC của web và timestamp. Sai thì dừng.
3. **Respond to Webhook**: trả 202 ngay.
4. **Callback running** về `callbackUrl`.
5. **Split In Batches** theo `stills` và `videoNodes`. Mỗi look: tải ảnh, gọi engine phim, đợi xong (Wait + Poll có giới hạn), upload lên VPS theo mục 5.
6. **Merge** kết quả.
7. **Callback done** với `videos` (dùng giá trị `file` trả về từ upload).
8. **Error Trigger** gửi `failed` kèm `error` để không để job treo.

## 8. Việc còn lại ngoài repo
- Chọn engine phim chuyên nghiệp trong n8n và nhập khóa của bên đó vào n8n. Repo không chứa khóa này.
- Chạy `sonnestra-ingest` trên VPS và thêm khối nginx `deploy/nginx/sonnestra-ingest.conf` (xem README VPS).
