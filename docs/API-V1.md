# API riêng của web: `/api/v1`

API này dành cho client bên ngoài trình duyệt (script, tích hợp, ứng dụng khác).
Tách hẳn khỏi `/api/*` đang phục vụ giao diện: API nội bộ dùng cookie phiên, còn
`/api/v1` chỉ nhận API key.

## Bật tính năng
1. Chạy migration `supabase/migrations/024_api_keys.sql` trong Supabase SQL Editor.
2. Deploy lại web. Không cần đổi biến môi trường, không cần đổi gì trên VPS.

## Tạo API key

**Cách thường dùng:** đăng nhập trên web, vào **Cài đặt**, mục **API key**, nhập tên rồi bấm **Tạo khóa mới**.
Khóa hiện ra một lần duy nhất. Sao chép và lưu lại ngay, vì server chỉ giữ SHA-256 của khóa và không thể hiển thị lại.

Mỗi tài khoản tối đa 10 khóa đang dùng. Thu hồi khóa cũ bằng nút **Thu hồi** trong cùng trang.

**Cách lập trình (tùy chọn):** các endpoint quản lý khóa xác thực bằng cookie phiên, không bằng API key.
Lấy cookie có tên bắt đầu bằng `sn-auth` từ DevTools > Application > Cookies rồi gọi:

```bash
curl -X POST https://ten-mien.com/api/keys \
  -H 'Content-Type: application/json' \
  -H 'Cookie: sn-auth=...; sn-auth.1=...' \
  -d '{"name":"Script của tôi"}'
```

| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/api/keys` | Liệt kê khóa đang dùng (không có khóa gốc) |
| POST | `/api/keys` | Tạo khóa. Body: `{ "name": "..." }`. Trả 201 kèm `key` |
| DELETE | `/api/keys/{id}` | Thu hồi khóa |

Phản hồi của `POST /api/keys` có trường `key` dạng `snk_...`. Đây là lần duy nhất khóa được trả về.

## Gọi API
Mọi yêu cầu gửi kèm header:

```
Authorization: Bearer snk_...
```

| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/api/v1/me` | Số dư credit của tài khoản |
| GET | `/api/v1/tokens` | Tổng hợp token (gói, hồi, nạp thêm) |
| GET | `/api/v1/jobs?limit=20&status=done` | Danh sách tác vụ, mới nhất trước. `limit` tối đa 100 |
| POST | `/api/v1/jobs` | Tạo tác vụ mới. Trả 201. Xem mục bên dưới |
| GET | `/api/v1/jobs/{id}` | Chi tiết một tác vụ |
| GET | `/api/v1/jobs/{id}/download` | 302 tới link có chữ ký (hết hạn 10 phút). Trả 409 nếu chưa xong |
| POST | `/api/v1/jobs/{id}/cancel` | Hủy tác vụ đang xếp hàng, hoàn credit |

### Tạo tác vụ

`POST /api/v1/jobs` nhận cùng body với `POST /api/jobs` trên web. Các trường chính:

| Trường | Ý nghĩa |
|---|---|
| `kind` | `video` (mặc định), `image`, `prompt`, `script` |
| `prompt` | Mô tả, 10 đến 1000 ký tự. Bắt buộc |
| `duration` | Thời lượng video, ví dụ `5s` (mặc định) |
| `aspectRatio` | `9:16` (mặc định), `16:9`, `1:1` |
| `resolution` | `720p` (mặc định), `1080p` |
| `service` | Dịch vụ video: `pika` (mặc định), `wan`, `ltx` |
| `pipeline` | `text_to_video` (mặc định), `image_to_video`, `long_video` |
| `style` | Phong cách, mặc định `cinematic` |
| `referenceImages` | Tối đa 3 đường dẫn ảnh thuộc tài khoản của bạn |

Ví dụ:

```bash
curl -X POST https://ten-mien.com/api/v1/jobs \
  -H "Authorization: Bearer $KEY" \
  -H 'Content-Type: application/json' \
  -d '{"kind":"video","prompt":"Một chú mèo đi dạo trong vườn hoa buổi sáng","duration":"5s","aspectRatio":"9:16"}'
```

Phản hồi 201:

```json
{
  "data": {
    "job": { "id": "...", "kind": "video", "status": "queued", "has_file": false, "...": "..." },
    "credit_cost": 5,
    "credit_balance": 95
  }
}
```

Credit bị trừ ngay khi tạo. Tác vụ bị hủy khi đang xếp hàng sẽ được hoàn credit.
Tạo tác vụ dùng chung giới hạn 5 yêu cầu/phút/tài khoản với web.

### Định dạng phản hồi
Thành công: `{ "data": { ... } }`
Lỗi: `{ "error": { "code": "...", "message": "..." } }`

| HTTP | code | Ý nghĩa |
|---|---|---|
| 400 | `INVALID_INPUT` | Body hoặc tham số sai |
| 401 | `UNAUTHORIZED` | Thiếu, sai, hoặc đã thu hồi khóa |
| 402 | `INSUFFICIENT_CREDITS` | Không đủ credit cho tác vụ |
| 404 | `NOT_FOUND` | Không tồn tại hoặc không phải của bạn (cùng một lỗi) |
| 409 | `NOT_READY` / `NOT_CANCELLABLE` | Chưa sẵn sàng / không hủy được |
| 429 | `RATE_LIMIT_EXCEEDED` | Quá 60 yêu cầu/phút cho mỗi khóa, hoặc tạo tác vụ quá 5/phút. Xem header `Retry-After` |
| 429 | `MAX_CONCURRENT_EXCEEDED` | Đang có quá nhiều tác vụ chạy đồng thời. Đợi tác vụ cũ xong |
| 500 | `INTERNAL` | Lỗi máy chủ |

### Ví dụ
```bash
KEY=snk_xxx
curl -H "Authorization: Bearer $KEY" https://ten-mien.com/api/v1/me
curl -H "Authorization: Bearer $KEY" "https://ten-mien.com/api/v1/jobs?status=done"
curl -L -H "Authorization: Bearer $KEY" https://ten-mien.com/api/v1/jobs/<id>/download -o video.mp4
```

Lưu ý: `curl -L` sẽ tự theo redirect tới media server. Khi đó không gửi header Authorization sang media server, vì link đã có chữ ký.

## Bảo mật
- Khóa không bao giờ được đưa vào trình duyệt hoặc mã phía client. Chỉ dùng từ server hoặc script.
- Thu hồi khóa ngay nếu nghi bị lộ: nút **Thu hồi** trong Cài đặt, hoặc `DELETE /api/keys/{id}`.
- API key không có quyền admin. Các thao tác admin vẫn chỉ qua giao diện quản trị.
- `last_used_at` được cập nhật mỗi lần dùng khóa để người dùng theo dõi.
