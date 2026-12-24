# API riêng của web: `/api/v1`

API này dành cho client bên ngoài trình duyệt (script, tích hợp, ứng dụng khác).
Tách hẳn khỏi `/api/*` đang phục vụ giao diện: API nội bộ dùng cookie phiên, còn
`/api/v1` chỉ nhận API key.

## Bật tính năng
1. Chạy migration `supabase/migrations/024_api_keys.sql`, `039_voice_kind.sql` (job giọng đọc) và `040_pixel_kind.sql` (job pixel) và `041_source_kind.sql` (job nguồn) trong Supabase SQL Editor.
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
| GET | `/api/v1/me` | Số dư credit, `max_concurrent` (số tác vụ chạy đồng thời tối đa theo gói) |
| GET | `/api/v1/tokens` | Tổng hợp token (gói, hồi, nạp thêm) |
| GET | `/api/v1/jobs?limit=20&status=done` | Danh sách tác vụ, mới nhất trước. `limit` tối đa 100 |
| POST | `/api/v1/jobs` | Tạo tác vụ mới. Trả 201. Xem mục bên dưới |
| GET | `/api/v1/jobs/{id}` | Chi tiết một tác vụ |
| GET | `/api/v1/jobs/{id}/download` | 302 tới link có chữ ký (hết hạn 10 phút). Trả 409 nếu chưa xong |
| GET | `/api/v1/jobs/{id}/download?variant=fast` | 302 tới bản tăng tốc x1.25 (chế độ hành động). Trả 409 `NOT_READY` nếu tác vụ không có bản này |
| POST | `/api/v1/jobs/{id}/cancel` | Hủy tác vụ đang xếp hàng, hoàn credit |
| POST | `/api/v1/uploads/reference` | Tải ảnh tham chiếu (byte thô, PNG/JPEG/WebP, tối đa 4 MB). Trả 201 `{ path }` |
| GET | `/api/v1/prompts` | Thư viện prompt mẫu đang bật. Trả `{ rows: [...] }` |
| GET | `/api/v1/script-prompts` | Prompt kịch bản đang bật (`pkey`, `version`, `body`). Trả `{ rows: [...] }` |
| GET | `/api/v1/voices` | Danh sách 25 giọng VieNeu dùng cho job `voice`. Trả `{ data: { voices: [{ id }] } }` |

#### Hình dạng phản hồi chính

- `GET /api/v1/me` trả `{ "data": { "user_id", "credit_balance", "max_concurrent" } }`.
  `max_concurrent` là số tác vụ đang xếp hàng hoặc đang chạy tối đa cùng lúc theo gói (thường là 1, gói cao hơn là 2 hoặc 3).
- `GET /api/v1/jobs` trả `{ "data": { "jobs": [ ... ], "limit": 20 } }`. Danh sách nằm trong trường `jobs`, không phải trực tiếp trong `data`.
- `POST /api/v1/jobs` trả `{ "data": { "job", "credit_cost", "credit_balance" } }` (snake_case).

## Tạo tác vụ

### Tải nguồn (`kind: source`)

Tải video từ YouTube, Bilibili, TikTok hoặc Douyin bằng yt-dlp. Nền tảng được suy ra từ URL ở máy chủ. Chỉ chấp nhận https, đúng tên miền trong danh sách hỗ trợ, và không có khoảng trắng hay thông tin đăng nhập trong URL.

```json
{
  "kind": "source",
  "prompt": "https://www.youtube.com/watch?v=VIDEO_ID",
  "source": { "url": "https://www.youtube.com/watch?v=VIDEO_ID", "quality": "720p", "ownershipConfirmed": true }
}
```

- `source.quality`: `720p` (mặc định), `1080p` hoặc `audio` (MP3).
- `source.ownershipConfirmed`: bắt buộc `true`. Bạn xác nhận đây là nội dung của mình hoặc bạn có quyền tải và sử dụng. Thiếu trường này thì tác vụ bị từ chối.
- Mỗi video tối đa 10 phút và 150 MB. Video riêng tư hoặc cần đăng nhập sẽ không tải được.
- Không có `referenceImages` hay `voiceover`.

Miễn phí, không trừ credit. Tất cả tác vụ nguồn đi qua một hàng chờ chung cho toàn hệ thống, xử lý lần lượt theo thứ tự gửi (mặc định một tác vụ tại một thời điểm). Mỗi tài khoản tối đa 2 tác vụ đang chờ/chạy và 50 lượt trong 24 giờ, vượt quá sẽ nhận lỗi 429 `RATE_LIMIT_EXCEEDED`.

Chỉ tải nội dung bạn có quyền sử dụng. Điều khoản của từng nền tảng vẫn áp dụng.

Cần migration `041_source_kind.sql`.

### Pixel hóa ảnh AI (`kind: pixel`)

Biến ảnh thành pixel art thật: vẽ ảnh độ phân giải cao, xóa nền, cắt sát nhân vật, thu nhỏ bằng box filter (không dùng bilinear), giảm bảng màu và làm sạch pixel rời. Alpha chỉ có 0 hoặc 255, không khử răng cưa.

Ba chế độ `pixel.mode`:

- `generate` (mặc định): vẽ bằng FLUX 3 Klein (`imageService: "flux"`) hoặc MiniMax H3 Image (`"minimax"`). Cần `prompt` từ 10 ký tự.
- `upload`: pixel hóa một ảnh của bạn đã tải lên `POST /api/v1/uploads/reference`. Truyền đúng một storage key trong `referenceImages`. Không gọi model vẽ.
- `reprocess`: đổi kích thước hoặc số màu trên khung gốc của một job pixel đã xong. Truyền `pixel.sourceJobId`. Không vẽ lại.

```json
{
  "kind": "pixel",
  "prompt": "hiệp sĩ mặc giáp bạc, cầm kiếm ngắn, áo choàng đỏ",
  "pixel": {
    "mode": "generate",
    "cellSize": 32,
    "colors": 16,
    "removeBg": true,
    "cleanup": true,
    "layout": "directions8",
    "view": "side",
    "imageService": "flux"
  }
}
```

- `pixel.cellSize`: 16, 24, 32, 48, 64 hoặc 128 px. Mặc định 32.
- `pixel.colors`: 8 đến 32 màu. Mặc định 16.
- `pixel.layout`: `single` (một khung), `directions8` (sheet 4×2, 8 hướng) hoặc `animation` (dãy khung, kèm `pixel.frames` từ 1 đến 8). Chỉ chế độ `generate` nhận `directions8` và `animation`.
- `pixel.view`: `side`, `front` hoặc `three_quarter`.
- Khung sau dùng khung đầu làm ảnh tham chiếu để giữ nhân vật nhất quán. Mỗi khung là một lần vẽ, nên sheet tốn credit theo số khung.

Kết quả là file PNG ở đúng kích thước đã chọn (không phóng to). `result_text` là JSON có `width`, `height`, `colorsUsed`, `bgMethod`, `layout` và `raw` (khung gốc, dùng cho `reprocess`).

Chi phí: `generate` = số khung × giá ảnh. `upload` và `reprocess` = mỗi lần 1 credit (giá tạm).

### Giọng đọc VieNeu (`kind: voice`)

Tạo một file WAV từ văn bản. Cần migration `039_voice_kind.sql`. Credit tính theo số ký tự: cứ 500 ký tự (làm tròn lên) là 1 token, tối thiểu 1.

```json
{ "kind": "voice", "voice": { "text": "Xin chào, đây là giọng đọc thử nghiệm.", "voice": "Hải Đăng", "speed": 1 } }
```

- `voice.text`: 1 đến 1000 ký tự. Bắt buộc.
- `voice.voice`: id giọng lấy từ `GET /api/v1/voices`. Bỏ trống để dùng giọng mặc định.
- `voice.gender`: `nu` hoặc `nam`, dùng khi không chọn `voice`.
- `voice.speed`: 0.5 đến 2.0, mặc định 1.

File tải về có định dạng `wav`. Job không nhận `referenceImages` hay `voiceover`.

### Nhạc (`kind: music`)

Tạo bài nhạc bằng Artes 1.0 Music. Trường `prompt` là mô tả bài hát, tối thiểu 10 ký tự.

```json
{ "kind": "music", "prompt": "Bài nhạc acoustic nhẹ nhàng về buổi sáng Hà Nội",
  "music": { "mode": "simple", "description": "Bài nhạc acoustic nhẹ nhàng về buổi sáng Hà Nội", "duration": 30, "instrumental": false } }
```

- `music.duration`: 5 đến 300 giây. Credit tính theo thời lượng, mỗi 30 giây (làm tròn lên) là 1 token.
- `music.mode`: `simple` (chỉ cần mô tả) hoặc `studio` (kèm `lyrics`, `vocals`, `arrangement`).
- `music.instrumental`: `true` để không hát.
- `music.description` là bắt buộc ở cả hai chế độ, tối thiểu 10 ký tự.

File tải về có thể là `mp3` hoặc `wav`.


`POST /api/v1/jobs` nhận cùng body với `POST /api/jobs` trên web. Các trường chính:

| Trường | Ý nghĩa |
|---|---|
| `kind` | `video` (mặc định), `image`, `script`, `music`, `voice`, `pixel`, `source` (xem các mục bên dưới) |
| `prompt` | Mô tả, 10 đến 1000 ký tự. Bắt buộc |
| `duration` | Thời lượng video, ví dụ `5s` (mặc định) |
| `aspectRatio` | `9:16` (mặc định), `16:9`, `1:1` |
| `resolution` | `720p` (mặc định), `1080p` |
| `service` | Dịch vụ video: `pika` (mặc định), `wan`, `ltx` |
| `pipeline` | `text_to_video` (mặc định), `image_to_video`, `long_video` |
| `style` | Phong cách, mặc định `cinematic` |
| `referenceImages` | Đường dẫn ảnh thuộc tài khoản của bạn. Tối đa 9 với video Pika (mặc định), 8 với Wan/LTX, 3 với ảnh FLUX, 8 với ảnh MiniMax. Vượt quá thì trả 400 |
| `actionMode` | `true` để tạo thêm bản video tăng tốc x1.25 bên cạnh bản thường (chỉ với `kind: video`). Mặc định `false`. Không tốn thêm credit |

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

### Chế độ hành động (bản x1.25)

Gửi `"actionMode": true` khi tạo video. Khi tác vụ xong, máy chủ có hai file:

- Bản thường: `GET /api/v1/jobs/{id}/download`
- Bản tăng tốc 1.25 lần: `GET /api/v1/jobs/{id}/download?variant=fast`

Trong `GET /api/v1/jobs/{id}`, trường `action_mode` cho biết tác vụ có bật chế độ này không,
và `has_fast_file` cho biết bản x1.25 đã sẵn sàng chưa. Nếu bản x1.25 không tạo được,
`has_fast_file` là `false` nhưng `has_file` vẫn là `true`, và bản thường vẫn tải được.

```bash
curl -X POST https://ten-mien.com/api/v1/jobs \
  -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' \
  -d '{"kind":"video","prompt":"Một chú mèo đi dạo trong vườn hoa buổi sáng","actionMode":true}'

curl -L -H "Authorization: Bearer $KEY" https://ten-mien.com/api/v1/jobs/<id>/download?variant=fast -o video_x125.mp4
```

Credit bị trừ ngay khi tạo. Tác vụ bị hủy khi đang xếp hàng sẽ được hoàn credit.
Tạo tác vụ dùng chung giới hạn 5 yêu cầu/phút/tài khoản với web.

Tác vụ đang xếp hàng hoặc đang chạy được tính vào giới hạn `max_concurrent` của gói. Nếu vượt, máy chủ trả 429 `MAX_CONCURRENT_EXCEEDED`. Client nên chờ rồi thử lại, hoặc đọc `max_concurrent` từ `/api/v1/me` và không gửi nhiều hơn số đó cùng lúc.

### Khuyến nghị cho client
- Đọc header `Retry-After` (số giây) khi nhận 429 và chờ đúng thời gian đó trước khi thử lại.
- Khi poll `GET /api/v1/jobs/{id}`, dùng khoảng cách tối thiểu 5 giây giữa các lần. Một khóa chỉ có 60 yêu cầu/phút dùng chung cho mọi thao tác.
- Không thử lại `POST /api/v1/jobs` khi gặp lỗi mạng. Yêu cầu có thể đã tới máy chủ và tạo job, nên thử lại sẽ trừ credit hai lần. Hãy kiểm tra danh sách `GET /api/v1/jobs` trước khi tạo lại.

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
