# Hợp đồng AI UGC với VPS

Web gọi VPS qua hai endpoint. Cả hai đều ký HMAC-SHA256 giống n8n:

- Header `x-sonnestra-timestamp`: Unix giây.
- Header `x-sonnestra-signature`: HMAC-SHA256 hex của chuỗi `<timestamp>.<body>`, khóa là `UGC_VPS_SECRET`.
- VPS từ chối nếu lệch thời gian quá 5 phút hoặc sai chữ ký (trả 401).

## Biến môi trường

| Nơi | Biến | Ghi chú |
|---|---|---|
| Web | `UGC_VPS_URL` | `https://...` (cho phép `http://localhost` khi phát triển) |
| Web | `UGC_VPS_SECRET` | Ít nhất 32 ký tự, giống hệt trên VPS |
| VPS | `UGC_VPS_SECRET` | Giống web |

## GET /health

Trả 200 với `{ "worker": "<tên hoặc phiên bản>" }`. Body rỗng.

## POST /ugc/jobs

Body JSON:

```json
{ "videoId": "<uuid của video trên web>", "promptId": "ugc-01", "title": "Serum dưỡng ẩm buổi sáng", "prompt": "…", "durationSec": 15 }
```

Web chỉ gọi endpoint này sau khi đã trừ token cho video (20 token mỗi 5 giây). Nếu VPS không nhận việc, web hoàn token.

- `durationSec` chỉ nhận 5, 10, 15, 20.
- Trả **202** kèm `{ "id": "<mã việc trên VPS>" }` khi đã nhận việc. 429 nếu worker đang bận.
- Việc tạo video chạy bất đồng bộ. Khi xong, VPS gọi callback bên dưới.

## POST /api/webhooks/ugc (VPS gọi về web)

Cùng cách ký HMAC với `UGC_VPS_SECRET`. Body JSON, một trong hai dạng:

```json
{ "videoId": "<uuid>", "status": "ready", "outputKey": "<userId>/ugc-<videoId>.mp4" }
{ "videoId": "<uuid>", "status": "failed", "error": "mô tả ngắn" }
```

- `ready`: `outputKey` phải đúng `<userId>/ugc-<videoId>.mp4`, nếu không web trả 422. Video được phát qua media server (`/ugc/...`), link ký hết hạn sau 10 phút.
- `failed`: web hoàn token cho video đó (chỉ một lần).
- Gọi lại nhiều lần vẫn an toàn.

Trình duyệt chỉ coi video "sẵn sàng" khi web nhận callback `ready`, không coi là xong khi VPS nhận việc.
