$ErrorActionPreference = 'Stop'
# Chạy: MOCK_KEY=snk_... npx tsx tests/powershell/mock-api-v1.ts   (cửa sổ khác)   rồi   $env:MOCK_KEY=...; pwsh -NoProfile -File tests/powershell/sonnestra-api.test.ps1
$script = Join-Path $PSScriptRoot '../../scripts/sonnestra-api.ps1'
$tmp = [IO.Path]::GetTempPath()
. $script
$key = $env:MOCK_KEY
if (-not $key) { throw 'Đặt biến môi trường MOCK_KEY giống lúc chạy mock-api-v1.ts.' }
$fail = 0
function T($name, [bool]$cond) { if ($cond) { Write-Host "ok: $name" } else { Write-Host "FAIL: $name" -ForegroundColor Red; $script:fail++ } }
function Throws($sb) { try { & $sb | Out-Null; return $null } catch { return $_.Exception.Message } }

# chuẩn hóa địa chỉ và khóa
T 'BaseUrl thêm http cho 127.0.0.1' ((ConvertTo-SnkBaseUrl '127.0.0.1:4010') -eq 'http://127.0.0.1:4010')
T 'BaseUrl gọt /api/v1 và dấu /' ((ConvertTo-SnkBaseUrl 'http://127.0.0.1:4010/api/v1/') -eq 'http://127.0.0.1:4010')
T 'BaseUrl domain thiếu https thành https' ((ConvertTo-SnkBaseUrl 'sonnestra.io.vn') -eq 'https://sonnestra.io.vn')
T 'BaseUrl từ chối http ngoài localhost' ($null -ne (Throws { ConvertTo-SnkBaseUrl 'http://sonnestra.io.vn' }))
T 'khóa: gọt nháy, BOM, khoảng trắng' ((ConvertTo-SnkKey ([string][char]0xFEFF + '  "' + $key + '"  ')) -eq $key)

# kết nối tốt, khóa đọc từ tệp có BOM và dấu nháy (hay gặp trên PowerShell)
$kf = (Join-Path $tmp 'snk_keyfile.txt'); [IO.File]::WriteAllText($kf, '"' + $key + '"' + "`r`n", (New-Object Text.UTF8Encoding($true)))
$c = Set-SonnestraConnection -BaseUrl 'http://127.0.0.1:4010' -KeyFile $kf
T 'đọc khóa từ tệp BOM + nháy' ($c.KeyOk -and $c.KeyLength -eq 47)
T 'Test-SonnestraConnection -Deep đạt' ((Test-SonnestraConnection -Deep) -eq $true)
$me = Get-SonnestraMe
T '/me trả số dư và max_concurrent' ($me.credit_balance -eq 321 -and $me.max_concurrent -eq 2)

# tiếng Việt khứ hồi (gửi UTF-8, đọc JSON không có charset)
$vi = 'Cô gái mặc áo dài trắng bên hồ Tây lúc hoàng hôn'
$png = Join-Path $tmp 'snk_ref1.png'; [IO.File]::WriteAllBytes($png, [Convert]::FromBase64String('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='))
$job = New-SonnestraJob -Kind image -Prompt $vi -AspectRatio 9:16 -ImageSize hd -ReferenceImage $png
T 'tiếng Việt giữ nguyên qua gửi và nhận' ($job.prompt -eq $vi)
T 'job trả credit_cost / credit_balance' ($job.credit_cost -eq 5 -and $job.credit_balance -eq 316 -and $job.status -eq 'queued')
$done = $job | Wait-SonnestraJob -PollSeconds 5
T 'Wait-SonnestraJob chờ tới done' ($done.status -eq 'done' -and $done.has_file)
$out = Join-Path $tmp 'snk_out_result.png'; Remove-Item $out -ErrorAction SilentlyContinue
$f = $done | Save-SonnestraResult -OutFile $out
T 'Save-SonnestraResult tải file, không gửi khóa sang media' ((Test-Path $out) -and (Get-Item $out).Length -gt 50)
T 'danh sách job' (@(Get-SonnestraJobList -Limit 5).Count -ge 1)

# lỗi: ảnh sai, ảnh quá nặng, prompt ngắn, job chưa xong
'khong phai anh' | Set-Content (Join-Path $tmp 'snk_fake.png')
T 'ảnh không phải ảnh bị từ chối rõ ràng' ((Throws { Send-SonnestraReference -Path (Join-Path $tmp 'snk_fake.png') }) -match 'không phải ảnh')
[IO.File]::WriteAllBytes((Join-Path $tmp 'snk_big.png'), (New-Object byte[] (5MB)))
T 'ảnh > 4MB báo trước khi tải' ((Throws { Send-SonnestraReference -Path (Join-Path $tmp 'snk_big.png') }) -match '4 MB')
T 'prompt ngắn báo INVALID_INPUT kèm gợi ý' ((Throws { New-SonnestraJob -Prompt 'ngan' }) -match 'INVALID_INPUT.*\|')
T 'tối đa 3 ảnh tham chiếu' ((Throws { New-SonnestraJob -Prompt $vi -ReferenceImage @($png,$png,$png,$png) }) -match 'Tối đa 3')
$j2 = New-SonnestraJob -Prompt 'Một chú mèo đi dạo trong vườn hoa buổi sáng'
T 'download khi chưa xong báo NOT_READY' ((Throws { Save-SonnestraResult -Id $j2.id -OutFile (Join-Path $tmp 'snk_x.mp4') }) -match 'NOT_READY')

# 429 được chờ và thử lại
$t0 = Get-Date; $m2 = Invoke-SonnestraApi -Method GET -Path '/api/v1/me?throttle=1' -WarningAction SilentlyContinue
T '429 chờ Retry-After rồi thử lại thành công' ($m2.credit_balance -eq 321 -and ((Get-Date) - $t0).TotalSeconds -ge 0.9)

# khóa sai / sai định dạng / thiếu
$null = Set-SonnestraConnection -BaseUrl 'http://127.0.0.1:4010' -Key ('snk_' + ('A' * 43))
T 'khóa sai: 401 UNAUTHORIZED có gợi ý' ((Throws { Get-SonnestraMe }) -match 'UNAUTHORIZED.*Tạo khóa mới')
T 'Test: khóa sai dừng ở bước 3' ((Test-SonnestraConnection) -eq $false)
$null = Set-SonnestraConnection -BaseUrl 'http://127.0.0.1:4010' -Key ($key.Substring(0, 30))
T 'Test: khóa ngắn dừng ở bước 2, không in khóa' ((Test-SonnestraConnection) -eq $false)

# sai địa chỉ
$null = Set-SonnestraConnection -BaseUrl 'http://127.0.0.1:4011' -Key $key
T 'sai tên miền (HTML 404): báo bước 1' ((Test-SonnestraConnection) -eq $false)
T 'API trả HTML: báo không phải JSON của API' ((Throws { Get-SonnestraMe }) -match 'không phải JSON')
$null = Set-SonnestraConnection -BaseUrl 'http://127.0.0.1:4012' -Key $key
T 'bị chuyển hướng: báo địa chỉ mới, không theo' ((Throws { Get-SonnestraMe }) -match 'chuyển hướng.*Đặt lại địa chỉ')
$null = Set-SonnestraConnection -BaseUrl 'http://127.0.0.1:4019' -Key $key
T 'không kết nối được: báo lỗi mạng' ((Throws { Get-SonnestraMe }) -match 'Không kết nối được')

$log = (Invoke-WebRequest -UseBasicParsing http://127.0.0.1:4010/__log).Content
T 'media server không nhận Authorization' (-not ($log -match 'media/signed.png \[auth\]'))
if ($fail -gt 0) { Write-Host "$fail kiểm tra lỗi" -ForegroundColor Red; exit 1 } else { Write-Host 'TẤT CẢ ĐẠT' -ForegroundColor Green }
