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
{ "promptId": "ugc-01", "title": "Serum dưỡng ẩm buổi sáng", "prompt": "…", "durationSec": 15 }
```

- `durationSec` chỉ nhận 5, 10, 15, 20.
- Trả **202** kèm `{ "id": "<mã việc trên VPS>" }` khi đã nhận việc. 429 nếu worker đang bận.
- Việc tạo video chạy bất đồng bộ. Trạng thái hoàn tất nên được gửi về web qua callback (chưa triển khai trong bản này).

Phía web chỉ coi việc là "đã gửi" khi nhận 202. Không hiển thị là "video xong".
