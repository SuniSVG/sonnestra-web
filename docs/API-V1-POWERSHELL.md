# Dùng API Sonnestra từ PowerShell và app khác

Dành cho `/api/v1` (xem `API-V1.md` cho toàn bộ endpoint). Script `scripts/sonnestra-api.ps1` chạy trên
**Windows PowerShell 5.1** và **PowerShell 7+**, tự xử lý các bẫy riêng của PowerShell (mã hóa tiếng Việt, chuyển hướng, giới hạn gọi).

## 1. Chuẩn bị
1. Đăng nhập web, vào **Cài đặt > API key**, tạo khóa `snk_...` (chỉ hiện một lần).
2. Cho phép chạy script (một lần, chỉ trong cửa sổ hiện tại):
   ```powershell
   Set-ExecutionPolicy -Scope Process Bypass
   Unblock-File .\scripts\sonnestra-api.ps1
   ```
3. Đặt khóa và địa chỉ làm biến môi trường để khỏi gõ lại:
   ```powershell
   $env:SONNESTRA_URL = 'https://ten-mien.com'
   $env:SONNESTRA_KEY = 'snk_...'
   ```
   Khóa dán có dấu nháy, khoảng trắng hay BOM (đọc từ tệp) đều được tự làm sạch.

## 2. Kiểm tra kết nối
```powershell
.\scripts\sonnestra-api.ps1 -Check          # địa chỉ web, định dạng khóa, khóa hợp lệ
.\scripts\sonnestra-api.ps1 -Check -Deep    # thêm: đọc danh sách tác vụ và tải thử một ảnh tham chiếu
```
Mỗi bước in `[OK]` hoặc `[LỖI]` kèm cách sửa. Khóa không bao giờ được in ra.

| Bước lỗi | Nguyên nhân thường gặp |
|---|---|
| 1. Địa chỉ web, HTTP 404 | Sai tên miền, hoặc web chưa deploy bản có `/api/v1` |
| 1. Địa chỉ web, bị chuyển hướng | Dùng đúng địa chỉ được báo (ví dụ có hoặc không có `www`). Script không tự theo chuyển hướng để khỏi gửi khóa sang nơi khác |
| 2. Định dạng khóa | Khóa phải là `snk_` + 43 ký tự (47 ký tự). Dán thiếu hoặc thừa |
| 3. Khóa hợp lệ, 401 | Khóa sai, đã thu hồi, hoặc thuộc web khác |

## 3. Dùng như thư viện
```powershell
. .\scripts\sonnestra-api.ps1                # nạp hàm (bằng dấu chấm)
Set-SonnestraConnection                      # đọc SONNESTRA_URL, SONNESTRA_KEY
Get-SonnestraMe                              # credit_balance, max_concurrent

# Ảnh có ảnh tham chiếu (tối đa 3, tự tải lên). -ImageSize hd = ảnh nhẹ ~1 megapixel
$job = New-SonnestraJob -Kind image -Prompt 'Cô gái mặc áo dài trắng bên hồ Tây' -AspectRatio 9:16 -ReferenceImage .\mat.png
$job | Wait-SonnestraJob | Save-SonnestraResult -OutFile .\anh.png

# Video
$v = New-SonnestraJob -Kind video -Prompt 'Chú mèo đi dạo trong vườn hoa buổi sáng' -Duration 10s -Service pika
$v | Wait-SonnestraJob | Save-SonnestraResult -OutFile .\video.mp4
```
Các hàm khác: `Get-SonnestraTokens`, `Get-SonnestraJobList -Limit 20 -Status done`, `Get-SonnestraJob -Id`, `Stop-SonnestraJob -Id`,
`Send-SonnestraReference -Path`, `Invoke-SonnestraApi` (gọi endpoint bất kỳ).

Hành vi cần biết:
- Gặp **429** (quá giới hạn) script chờ đúng `Retry-After` rồi thử lại, tối đa 5 lần.
- **Lỗi mạng** thì không tự thử lại: yêu cầu có thể đã tới máy chủ, tạo tác vụ lần nữa sẽ trừ token hai lần. Kiểm tra `Get-SonnestraJobList` trước.
- Link tải kết quả nằm trên máy chủ media và đã có chữ ký, nên khóa **không** được gửi sang đó.
- `Wait-SonnestraJob` hỏi trạng thái mỗi 6 giây (tối thiểu 5), vì mỗi khóa chỉ có 60 yêu cầu/phút.

## 4. Gọi thẳng bằng Invoke-RestMethod (không dùng script)
```powershell
$base = 'https://ten-mien.com'
$h = @{ Authorization = "Bearer $env:SONNESTRA_KEY" }

(Invoke-RestMethod "$base/api/v1/me" -Headers $h).data

# Tạo tác vụ: gửi BYTE UTF-8, không gửi chuỗi. Windows PowerShell 5.1 mã hóa chuỗi sai và làm hỏng tiếng Việt.
$body = @{ kind = 'image'; prompt = 'Cô gái mặc áo dài trắng bên hồ Tây'; aspectRatio = '9:16' } | ConvertTo-Json -Compress
Invoke-RestMethod "$base/api/v1/jobs" -Method Post -Headers $h `
  -Body ([Text.Encoding]::UTF8.GetBytes($body)) -ContentType 'application/json; charset=utf-8'

# Tải ảnh tham chiếu: byte thô, PNG/JPEG/WebP, tối đa 4 MB. Trả { data: { path } }
Invoke-RestMethod "$base/api/v1/uploads/reference" -Method Post -Headers $h -InFile .\mat.png -ContentType 'image/png'
```
Lưu ý: trên Windows PowerShell 5.1, `Invoke-RestMethod` có thể hiển thị sai tiếng Việt trong **phản hồi** (JSON không khai báo charset).
Dùng script ở mục 3 nếu cần đọc chữ có dấu từ phản hồi.

## 5. App khác (curl, Python, Node, n8n)
- Header: `Authorization: Bearer snk_...`. Cũng nhận `X-API-Key: snk_...` hoặc `Authorization: snk_...` (không có `Bearer`).
- Phản hồi luôn là `{ "data": ... }` hoặc `{ "error": { "code", "message" } }`.
- `GET /api/v1/health` không cần khóa, dùng để thử địa chỉ trước.
- CORS đã mở cho `/api/v1`, nhưng **không đặt khóa trong mã chạy ở trình duyệt**. Chỉ gọi từ máy chủ hoặc script.
- Tạo tác vụ ảnh có thêm: `imageService` (`flux` mặc định, `qwen`), `imageSize` (`hd`), `referenceImages` (đường dẫn từ upload, tối đa 3, chỉ dùng với `flux`).
  `imageSize` cần web v41 trở lên.

## 6. Giới hạn
| | |
|---|---|
| Mọi yêu cầu có khóa | 60/phút mỗi khóa |
| Tạo tác vụ | 5/phút mỗi tài khoản |
| Tải ảnh tham chiếu | 20/phút, tối đa 4 MB, PNG/JPEG/WebP |
| Ảnh tham chiếu mỗi tác vụ | 3 |
| Tác vụ chạy cùng lúc | theo gói, xem `max_concurrent` ở `/api/v1/me` |

## 7. Kiểm thử script
`tests/powershell/` có máy chủ giả đúng hợp đồng `/api/v1` (dùng chính hàm đọc khóa của web) và bộ test:
```bash
export MOCK_KEY=snk_$(node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))")
npx tsx tests/powershell/mock-api-v1.ts &                  # lắng nghe 127.0.0.1:4010
pwsh -NoProfile -File tests/powershell/sonnestra-api.test.ps1
```

## 8. Ví dụ: tạo video chú mèo và tải về
`scripts/tao-video-meo.ps1` là một ví dụ đầy đủ: tạo video, chờ xong, rồi lưu file về máy. Đặt script cùng thư mục với `sonnestra-api.ps1`.

```powershell
$env:SONNESTRA_URL = 'https://ten-mien.com'
$env:SONNESTRA_KEY = 'snk_...'

.\tao-video-meo.ps1                                   # 5 giây, dọc 9:16, lưu thành .\meo.mp4
.\tao-video-meo.ps1 -Duration 10s -AspectRatio 16:9 -Out .\meo-nang.mp4
```

Hoặc gọi trực tiếp bằng ba hàm trong module:

```powershell
. .\sonnestra-api.ps1
Set-SonnestraConnection
$job = New-SonnestraJob -Kind video -Prompt 'Một chú mèo cam đi dạo trong vườn hoa buổi sáng' -Duration 5s -AspectRatio 9:16
Wait-SonnestraJob -Id $job.id | Save-SonnestraResult -OutFile .\meo.mp4
```

Script đã được kiểm tra với PowerShell 7.4.6 trên máy chủ giả đúng hợp đồng `/api/v1`. Chưa chạy với video thật vì môi trường kiểm tra không kết nối được hệ thống thật.
