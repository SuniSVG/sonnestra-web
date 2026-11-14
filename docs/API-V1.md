# API riêng của web: `/api/v1`

API này dành cho client bên ngoài trình duyệt (script, tích hợp, ứng dụng khác).
Tách hẳn khỏi `/api/*` đang phục vụ giao diện: API nội bộ dùng cookie phiên, còn
`/api/v1` chỉ nhận API key.

## Bật tính năng
1. Chạy migration `supabase/migrations/024_api_keys.sql` trong Supabase SQL Editor.
2. Deploy lại web. Không cần đổi biến môi trường, không cần đổi gì trên VPS.

## Tạo API key
Phải đăng nhập trên trình duyệt. Mỗi tài khoản tối đa 10 khóa đang dùng.

```bash
# Tạo khóa. Cần cookie phiên: copy mọi cookie có tên bắt đầu bằng sn-auth (DevTools > Application > Cookies)
curl -X POST https://ten-mien.com/api/keys \
  -H 'Content-Type: application/json' \
  -H 'Cookie: sn-auth=...; sn-auth.1=...' \
  -d '{"name":"Script của tôi"}'
```

Phản hồi có trường `key` (dạng `snk_...`). **Khóa chỉ hiện một lần.** Server chỉ lưu SHA-256 của khóa.

| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/api/keys` | Liệt kê khóa đang dùng (không có khóa gốc) |
| POST | `/api/keys` | Tạo khóa. Body: `{ "name": "..." }` |
| DELETE | `/api/keys/{id}` | Thu hồi khóa |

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
| GET | `/api/v1/jobs/{id}` | Chi tiết một tác vụ |
| GET | `/api/v1/jobs/{id}/download` | 302 tới link có chữ ký (hết hạn 10 phút). Trả 409 nếu chưa xong |
| POST | `/api/v1/jobs/{id}/cancel` | Hủy tác vụ đang xếp hàng, hoàn credit |

Tạo tác vụ mới hiện chưa có trên `/api/v1`. Dùng `POST /api/jobs` (cần cookie phiên) cho đến khi phần đó được tách thành hàm dùng chung.

### Định dạng phản hồi
Thành công: `{ "data": { ... } }`
Lỗi: `{ "error": { "code": "...", "message": "..." } }`

| HTTP | code | Ý nghĩa |
|---|---|---|
| 400 | `INVALID_INPUT` | Tham số sai |
| 401 | `UNAUTHORIZED` | Thiếu, sai, hoặc đã thu hồi khóa |
| 404 | `NOT_FOUND` | Không tồn tại hoặc không phải của bạn (cùng một lỗi) |
| 409 | `NOT_READY` / `NOT_CANCELLABLE` | Chưa sẵn sàng / không hủy được |
| 429 | `RATE_LIMIT_EXCEEDED` | Quá 60 yêu cầu/phút cho mỗi khóa. Xem header `Retry-After` |
| 500 | `INTERNAL` | Lỗi máy chủ |

### Ví dụ
```bash
KEY=snk_xxx
curl -H "Authorization: Bearer $KEY" https://ten-mien.com/api/v1/jobs?status=done
curl -L -H "Authorization: Bearer $KEY" https://ten-mien.com/api/v1/jobs/<id>/download -o video.mp4
```

Lưu ý: `curl -L` sẽ tự theo redirect tới media server. Khi đó không gửi header Authorization sang media server, vì link đã có chữ ký.

## Bảo mật
- Khóa không bao giờ được đưa vào trình duyệt hoặc mã phía client. Chỉ dùng từ server hoặc script.
- Thu hồi khóa ngay nếu nghi bị lộ: `DELETE /api/keys/{id}`.
- API key không có quyền admin. Các thao tác admin vẫn chỉ qua giao diện quản trị.
- `last_used_at` được cập nhật mỗi lần dùng khóa để người dùng theo dõi.
