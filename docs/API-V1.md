# API của SONNESTRA: `/api/v1`

API cho client bên ngoài trình duyệt (script, tích hợp, ứng dụng khác). Xác thực bằng
API key. Tách hẳn khỏi `/api/*` đang phục vụ giao diện, vốn dùng cookie phiên.

Đặc tả máy đọc được (OpenAPI 3.1): `GET /api/v1/openapi.json` (công khai).

## Triển khai
1. Chạy migration `supabase/migrations/024_api_keys.sql` trong Supabase SQL Editor.
2. Deploy lại web. Không cần biến môi trường mới, không cần đổi gì trên VPS.

## Tạo và quản lý API key
Vào **Cài đặt → API** trên web để tạo, sao chép và thu hồi khóa.
Mỗi tài khoản tối đa 10 khóa đang dùng. Khóa dạng `snk_...` chỉ hiện một lần lúc tạo.
Server chỉ lưu SHA-256 của khóa.

Quản lý khóa cũng có API, dùng phiên đăng nhập trình duyệt (không dùng API key):

| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/api/keys` | Liệt kê khóa đang dùng (không có khóa gốc) |
| POST | `/api/keys` | Tạo khóa. Body `{ "name": "..." }`. Trả về `key` một lần |
| DELETE | `/api/keys/{id}` | Thu hồi khóa |

## Xác thực
Mọi yêu cầu tới `/api/v1` (trừ `openapi.json`) gửi header:

```
Authorization: Bearer snk_...
```

## Endpoint

| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/api/v1/me` | Số dư credit |
| GET | `/api/v1/tokens` | Tổng hợp token (gói, hồi, nạp thêm) |
| GET | `/api/v1/jobs?limit=20&status=done` | Danh sách tác vụ, mới nhất trước. `limit` tối đa 100 |
| POST | `/api/v1/jobs` | Tạo tác vụ mới, trừ credit. Trả 201 |
| GET | `/api/v1/jobs/{id}` | Chi tiết tác vụ |
| POST | `/api/v1/jobs/{id}/cancel` | Hủy tác vụ đang xếp hàng, hoàn credit |
| GET | `/api/v1/jobs/{id}/download` | 302 tới link video có chữ ký (hết hạn 10 phút). 409 nếu chưa xong |
| GET | `/api/v1/openapi.json` | Đặc tả OpenAPI |

### Tạo tác vụ
Body giống `POST /api/jobs` của web: `kind` (`video`, `image`, `prompt`, `script`), `prompt`,
và các trường tùy theo loại như `duration`, `aspectRatio`, `resolution`, `style`, `pipeline`,
`service`, `referenceImages`, `voiceover`, `imageService`, `scriptOptions`, `promptOptions`, `lookbook`.
Giá credit được tính ở server, client không tự quyết định giá.

```bash
curl -X POST https://ten-mien.com/api/v1/jobs \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d '{"kind":"prompt","prompt":"Một quảng cáo cà phê buổi sáng"}'
```

Trả về `{ "data": { "job": {...}, "credit_cost": 1, "credit_balance": 99 } }` với mã 201.

### Ví dụ khác
```bash
curl -H "Authorization: Bearer $KEY" https://ten-mien.com/api/v1/jobs?status=done
curl -L -H "Authorization: Bearer $KEY" https://ten-mien.com/api/v1/jobs/<id>/download -o video.mp4
```
`curl -L` tự theo redirect tới media server. Link đã có chữ ký nên không cần gửi lại header.

## Định dạng phản hồi
- Thành công: `{ "data": { ... } }`
- Lỗi: `{ "error": { "code": "...", "message": "..." } }`
- Mọi phản hồi có `Cache-Control: no-store`. Đường dẫn không tồn tại dưới `/api/v1` trả JSON 404.

| HTTP | code | Ý nghĩa |
|---|---|---|
| 400 | `INVALID_INPUT` / `INVALID_JSON` | Tham số hoặc body sai |
| 401 | `UNAUTHORIZED` | Thiếu, sai, hoặc đã thu hồi khóa |
| 402 | `INSUFFICIENT_CREDITS` | Không đủ credit để tạo tác vụ |
| 404 | `NOT_FOUND` | Không tồn tại hoặc không phải của bạn (cùng một lỗi) |
| 409 | `NOT_READY` / `NOT_CANCELLABLE` / `MAX_CONCURRENT_EXCEEDED` | Chưa sẵn sàng, không hủy được, hoặc đã đạt số tác vụ chạy đồng thời |
| 429 | `RATE_LIMIT_EXCEEDED` | Quá 60 yêu cầu/phút cho mỗi khóa (xem `Retry-After`). Tạo tác vụ: tối đa 5/phút cho mỗi tài khoản, dùng chung với web |
| 500 | `INTERNAL` | Lỗi máy chủ |

## Bảo mật
- Không đưa khóa vào trình duyệt hoặc mã phía client. Chỉ dùng từ server hoặc script.
- Thu hồi ngay khi nghi khóa bị lộ (Cài đặt → API, hoặc `DELETE /api/keys/{id}`).
- API key không có quyền admin. Thao tác quản trị chỉ qua giao diện admin.
- `last_used_at` được cập nhật mỗi lần dùng khóa.

## Giới hạn hiện tại
- Chưa có Idempotency-Key cho POST. Nếu client gửi lại yêu cầu sau khi mất kết nối, có thể tạo hai tác vụ. Cần làm thêm trước khi dùng cho tích hợp tự động quan trọng.
- Chưa có CORS. API dành cho server-to-server, không gọi trực tiếp từ trình duyệt của bên thứ ba.
