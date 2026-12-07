<#
.SYNOPSIS
  Client PowerShell cho API Sonnestra (/api/v1). Chạy trên Windows PowerShell 5.1 và PowerShell 7+.

.DESCRIPTION
  Cách dùng nhanh:
    .\sonnestra-api.ps1 -BaseUrl https://ten-mien.com -Key snk_xxx -Check        # kiểm tra kết nối, chỉ rõ bước nào hỏng
    . .\sonnestra-api.ps1                                                         # nạp hàm vào phiên hiện tại
    Set-SonnestraConnection -BaseUrl https://ten-mien.com -Key snk_xxx
    $job = New-SonnestraJob -Kind image -Prompt "Cô gái mặc áo dài trắng bên hồ" -AspectRatio 9:16 -ReferenceImage .\mat.png
    Wait-SonnestraJob -Id $job.id | Save-SonnestraResult -OutFile .\anh.png

  Khóa lấy từ web: Cài đặt > API key. Có thể đặt biến môi trường SONNESTRA_KEY và SONNESTRA_URL để khỏi gõ lại.
  Khóa không bao giờ được in ra màn hình hay đưa vào thông báo lỗi.
#>
[CmdletBinding()]
param(
  [string]$BaseUrl,
  [string]$Key,
  [string]$KeyFile,
  [switch]$Check,
  [switch]$Deep
)

# Windows PowerShell 5.1 mặc định có thể dùng TLS cũ: bật TLS 1.2 (PowerShell 7 đã đúng sẵn).
if ($PSVersionTable.PSEdition -ne 'Core') {
  try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }
}

$script:SnkIsCore = ($PSVersionTable.PSVersion.Major -ge 7)
$script:SnkBase = $null
$script:SnkKey = $null
$script:SnkMaxRefBytes = 4MB

# ---------------------------------------------------------------- tiện ích

function ConvertTo-SnkKey {
  # Làm sạch khóa dán vào: bỏ BOM, ký tự rộng 0, khoảng trắng, dấu nháy hoặc <> bao ngoài (hay gặp khi đọc từ tệp).
  param([string]$Raw)
  if ($null -eq $Raw) { return '' }
  $k = ($Raw -replace '[\u200B-\u200D\u2060\uFEFF]', '').Trim()
  for ($i = 0; $i -lt 2; $i++) {
    if ($k -match '^"([^"]*)"$' -or $k -match "^'([^']*)'$" -or $k -match '^<([^<>]*)>$' -or $k -match '^`([^`]*)`$') { $k = $Matches[1].Trim() } else { break }
  }
  return $k
}

function ConvertTo-SnkBaseUrl {
  # "sonnestra.io.vn", "https://sonnestra.io.vn/", "https://sonnestra.io.vn/api/v1" đều cho ra https://sonnestra.io.vn
  param([string]$Url)
  $raw = ($Url -replace '[\u200B-\u200D\u2060\uFEFF]', '').Trim()
  if (-not $raw) { throw 'Chưa có địa chỉ web. Truyền -BaseUrl https://ten-mien.com hoặc đặt biến môi trường SONNESTRA_URL.' }
  if ($raw -notmatch '^[a-z][a-z0-9+.-]*://') {
    $hostPart = ($raw -split '[/?#]')[0] -replace ':\d+$', ''
    if ($hostPart -in @('localhost', '127.0.0.1')) { $raw = "http://$raw" } else { $raw = "https://$raw" }
  }
  try { $u = [Uri]$raw } catch { throw "Địa chỉ web không hợp lệ: $Url" }
  $local = ($u.Host -in @('localhost', '127.0.0.1'))
  if ($u.Scheme -ne 'https' -and -not ($u.Scheme -eq 'http' -and $local)) { throw 'Địa chỉ web phải dùng https (http chỉ cho phép với localhost).' }
  return $u.GetLeftPart([UriPartial]::Authority)
}

function New-SnkError {
  param([string]$Message, [int]$Status = 0, [string]$Code = '', $RetryAfter = $null)
  $ex = New-Object System.Exception($Message)
  $ex.Data['Status'] = $Status
  $ex.Data['Code'] = $Code
  $ex.Data['RetryAfter'] = $RetryAfter
  return $ex
}

function Get-SnkHint {
  param([int]$Status, [string]$Code)
  switch ($Code) {
    'UNAUTHORIZED' { return 'Khóa sai, đã thu hồi hoặc dán thiếu ký tự. Tạo khóa mới ở Cài đặt > API key rồi thử lại.' }
    'INSUFFICIENT_CREDITS' { return 'Không đủ token cho tác vụ này. Nạp thêm trên web.' }
    'RATE_LIMIT_EXCEEDED' { return 'Gọi quá nhanh. Chờ rồi thử lại (tối đa 60 yêu cầu/phút cho mỗi khóa).' }
    'MAX_CONCURRENT_EXCEEDED' { return 'Đang có quá nhiều tác vụ chạy cùng lúc theo gói của bạn. Chờ tác vụ cũ xong.' }
    'NOT_READY' { return 'Tác vụ chưa xong. Dùng Wait-SonnestraJob để chờ.' }
    'INVALID_INPUT' { return 'Dữ liệu gửi lên chưa hợp lệ (prompt 10 đến 1000 ký tự, tối đa 3 ảnh tham chiếu).' }
    'TOO_LARGE' { return 'Ảnh nặng hơn 4 MB. Giảm kích thước rồi tải lại.' }
  }
  if ($Status -eq 404) { return 'Không tìm thấy. Kiểm tra lại địa chỉ web: web phải đã deploy bản có /api/v1.' }
  return ''
}

function Send-SnkRequest {
  # Gửi một yêu cầu HTTP bằng HttpClient (cùng hành vi trên Windows PowerShell 5.1 và PowerShell 7).
  # Trả { Status; Headers (khóa chữ thường); Bytes }. Không ném lỗi theo mã HTTP.
  # Không tự theo chuyển hướng (MaxRedirect = 0) để khóa không bị gửi sang địa chỉ khác.
  # Dùng HttpClient thay Invoke-WebRequest vì hai phiên bản PowerShell xử lý lỗi HTTP và chuyển hướng rất khác nhau.
  param(
    [string]$Method, [string]$Uri, [hashtable]$Headers, [byte[]]$BodyBytes, [string]$ContentType,
    [string]$OutFile, [int]$MaxRedirect = 0, [int]$TimeoutSec = 120
  )
  Add-Type -AssemblyName System.Net.Http
  $handler = New-Object System.Net.Http.HttpClientHandler
  $handler.AllowAutoRedirect = ($MaxRedirect -gt 0)
  if ($MaxRedirect -gt 0) { $handler.MaxAutomaticRedirections = $MaxRedirect }
  try { $handler.DefaultProxyCredentials = [System.Net.CredentialCache]::DefaultCredentials } catch { }   # proxy công ty
  $client = New-Object System.Net.Http.HttpClient($handler)
  $client.Timeout = [TimeSpan]::FromSeconds($TimeoutSec)
  $msg = $null; $resp = $null; $fs = $null
  try {
    $msg = New-Object System.Net.Http.HttpRequestMessage((New-Object System.Net.Http.HttpMethod($Method)), $Uri)
    if ($Headers) { foreach ($k in $Headers.Keys) { [void]$msg.Headers.TryAddWithoutValidation($k, [string]$Headers[$k]) } }
    if ($null -ne $BodyBytes) {
      $content = New-Object System.Net.Http.ByteArrayContent(, $BodyBytes)
      if ($ContentType) { $content.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::Parse($ContentType) }
      $msg.Content = $content
    }
    $resp = $client.SendAsync($msg, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
    $status = [int]$resp.StatusCode
    $hdr = @{}
    foreach ($h in $resp.Headers) { $hdr[$h.Key.ToLower()] = (@($h.Value) -join ',') }
    foreach ($h in $resp.Content.Headers) { $hdr[$h.Key.ToLower()] = (@($h.Value) -join ',') }
    if ($resp.Headers.Location) { $hdr['location'] = $resp.Headers.Location.OriginalString }
    $bytes = $null
    if ($OutFile -and $status -eq 200) {
      $in = $resp.Content.ReadAsStreamAsync().GetAwaiter().GetResult()
      $fs = [System.IO.File]::Create($OutFile)
      $in.CopyTo($fs); $fs.Dispose(); $fs = $null
    } else {
      $bytes = $resp.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult()
    }
    return [pscustomobject]@{ Status = $status; Headers = $hdr; Bytes = $bytes }
  } catch {
    $m = $_.Exception.Message
    if ($_.Exception.InnerException) { $m = $_.Exception.InnerException.Message }
    if ($_.Exception -is [System.Threading.Tasks.TaskCanceledException] -or $m -match 'canceled|timed out') { $m = "hết thời gian chờ ($TimeoutSec giây)" }
    throw (New-Object System.Exception($m))
  } finally {
    if ($fs) { $fs.Dispose() }
    if ($resp) { $resp.Dispose() }
    if ($msg) { $msg.Dispose() }
    $client.Dispose()
  }
}

function ConvertFrom-SnkBody {
  param($Resp)
  if ($null -eq $Resp.Bytes -or $Resp.Bytes.Length -eq 0) { return $null }
  # Giải mã UTF-8 thủ công: Windows PowerShell 5.1 tự giải mã JSON không có charset bằng ISO-8859-1 và làm hỏng tiếng Việt.
  $text = [Text.Encoding]::UTF8.GetString($Resp.Bytes)
  try { return ($text | ConvertFrom-Json) } catch { return $null }
}

function Invoke-SonnestraApi {
  <#
  .SYNOPSIS
    Gọi một endpoint /api/v1 có khóa. Trả về phần "data" của phản hồi; lỗi được ném kèm gợi ý tiếng Việt.
  #>
  param(
    [Parameter(Mandatory)][ValidateSet('GET', 'POST', 'DELETE')][string]$Method,
    [Parameter(Mandatory)][string]$Path,
    $Body,
    [string]$InFile,
    [string]$ContentType,
    [switch]$NoAuth,
    [int]$MaxRetries = 5
  )
  if (-not $script:SnkBase) { throw 'Chưa kết nối. Chạy Set-SonnestraConnection -BaseUrl ... -Key snk_... trước.' }
  $headers = @{ 'Accept' = 'application/json' }
  if (-not $NoAuth) {
    if (-not $script:SnkKey) { throw 'Chưa có khóa. Chạy Set-SonnestraConnection -BaseUrl ... -Key snk_... trước.' }
    $headers['Authorization'] = "Bearer $($script:SnkKey)"
  }
  $bytes = $null; $ctype = $null
  if ($InFile) {
    $bytes = [IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $InFile).Path); $ctype = $ContentType
  } elseif ($null -ne $Body) {
    # Gửi byte UTF-8 rõ ràng: nếu truyền chuỗi, Windows PowerShell 5.1 có thể mã hóa sai và làm hỏng tiếng Việt.
    $json = $Body | ConvertTo-Json -Depth 8 -Compress
    $bytes = [Text.Encoding]::UTF8.GetBytes($json); $ctype = 'application/json; charset=utf-8'
  }
  $uri = $script:SnkBase + $Path

  for ($try = 0; ; $try++) {
    try {
      $resp = Send-SnkRequest -Method $Method -Uri $uri -Headers $headers -BodyBytes $bytes -ContentType $ctype
    } catch {
      # Không tự thử lại khi lỗi mạng: yêu cầu có thể đã tới máy chủ (tạo tác vụ sẽ trừ token hai lần).
      throw (New-SnkError ("Không kết nối được tới $($script:SnkBase): $($_.Exception.Message). Kiểm tra mạng, địa chỉ web, VPN/proxy." + $(if ($Method -eq 'POST') { ' Nếu đang tạo tác vụ, hãy kiểm tra Get-SonnestraJobList trước khi tạo lại.' } else { '' })) 0 'NETWORK')
    }
    $s = $resp.Status
    if ($s -in 301, 302, 307, 308) {
      $loc = $resp.Headers['location']
      $origin = ''; try { $origin = ([Uri]$loc).GetLeftPart([UriPartial]::Authority) } catch { }
      throw (New-SnkError ("Máy chủ chuyển hướng ($s) sang $loc. Không tự theo để tránh gửi khóa sang địa chỉ khác. Đặt lại địa chỉ web thành $origin." ) $s 'REDIRECT')
    }
    $json = ConvertFrom-SnkBody $resp
    if ($s -ge 200 -and $s -lt 300) {
      if ($null -ne $json -and $json.PSObject.Properties['data']) { return $json.data }
      return $json
    }
    $code = ''; $msg = ''
    if ($null -ne $json -and $json.PSObject.Properties['error']) { $code = [string]$json.error.code; $msg = [string]$json.error.message }
    if ($s -eq 429 -and $try -lt $MaxRetries) {
      $wait = 10
      if ($resp.Headers.ContainsKey('retry-after')) { $n = 0; if ([int]::TryParse($resp.Headers['retry-after'], [ref]$n)) { $wait = [Math]::Min([Math]::Max($n, 1), 120) } }
      Write-Warning "Quá giới hạn yêu cầu ($code). Chờ $wait giây rồi thử lại ($($try + 1)/$MaxRetries)."
      Start-Sleep -Seconds $wait
      continue
    }
    if (-not $code -and $null -eq $json) {
      $head = ''; if ($resp.Bytes) { $head = [Text.Encoding]::UTF8.GetString($resp.Bytes, 0, [Math]::Min(80, $resp.Bytes.Length)) -replace '\s+', ' ' }
      $msg = "Phản hồi không phải JSON của API (HTTP $s). Địa chỉ web có đúng không? Đầu phản hồi: $head"
    }
    $hint = Get-SnkHint -Status $s -Code $code
    $text = "Sonnestra API $s $code`: $msg"
    if ($hint) { $text += " | $hint" }
    $ra = $null; if ($resp.Headers.ContainsKey('retry-after')) { $ra = $resp.Headers['retry-after'] }
    throw (New-SnkError $text $s $code $ra)
  }
}

# ---------------------------------------------------------------- kết nối

function Set-SonnestraConnection {
  <#
  .SYNOPSIS
    Đặt địa chỉ web và khóa cho phiên hiện tại. Mặc định đọc SONNESTRA_URL và SONNESTRA_KEY nếu không truyền.
  #>
  param([string]$BaseUrl, [string]$Key, [string]$KeyFile)
  if (-not $BaseUrl) { $BaseUrl = $env:SONNESTRA_URL }
  if (-not $Key -and $KeyFile) { $Key = Get-Content -LiteralPath $KeyFile -Raw -Encoding UTF8 }
  if (-not $Key) { $Key = $env:SONNESTRA_KEY }
  $script:SnkBase = ConvertTo-SnkBaseUrl $BaseUrl
  $k = ConvertTo-SnkKey $Key
  if (-not $k) { throw 'Chưa có khóa API. Truyền -Key snk_... (hoặc -KeyFile, hoặc biến môi trường SONNESTRA_KEY).' }
  $script:SnkKey = $k
  [pscustomobject]@{ BaseUrl = $script:SnkBase; KeyOk = ($k -match '^snk_[A-Za-z0-9_-]{43}$'); KeyLength = $k.Length }
}

function Test-SonnestraConnection {
  <#
  .SYNOPSIS
    Chẩn đoán từng bước: địa chỉ web, định dạng khóa, khóa hợp lệ, (với -Deep) đọc danh sách và tải ảnh thử.
    In OK/LỖI cho từng bước kèm cách sửa. Trả về $true nếu tất cả đạt.
  #>
  param([switch]$Deep)
  $allOk = $true
  function Step($ok, $name, $detail) {
    if ($ok) { Write-Host ("  [OK]   {0}  {1}" -f $name, $detail) -ForegroundColor Green }
    else { Write-Host ("  [LỖI]  {0}  {1}" -f $name, $detail) -ForegroundColor Red }
  }
  Write-Host "Kiểm tra kết nối Sonnestra ($($script:SnkBase))"

  # 1) địa chỉ web: /api/v1/health không cần khóa
  try {
    $r = Send-SnkRequest -Method GET -Uri ($script:SnkBase + '/api/v1/health') -Headers @{ Accept = 'application/json' } -TimeoutSec 30
    $j = ConvertFrom-SnkBody $r
    if ($r.Status -eq 200 -and $j -and $j.data.ok) { Step $true '1. Địa chỉ web' 'API v1 trả lời.' }
    elseif ($r.Status -in 301, 302, 307, 308) { Step $false '1. Địa chỉ web' ("Bị chuyển hướng sang " + $r.Headers['location'] + '. Dùng địa chỉ đó làm BaseUrl.'); $allOk = $false }
    elseif ($r.Status -eq 404) { Step $false '1. Địa chỉ web' 'HTTP 404: web chưa có /api/v1 (chưa deploy) hoặc sai tên miền.'; $allOk = $false }
    else { Step $false '1. Địa chỉ web' "HTTP $($r.Status), phản hồi không phải API Sonnestra. Kiểm tra tên miền."; $allOk = $false }
  } catch {
    Step $false '1. Địa chỉ web' ("Không kết nối được: " + $_.Exception.Message + ' (kiểm tra mạng, DNS, VPN/proxy).'); $allOk = $false
  }
  if (-not $allOk) { return $false }

  # 2) định dạng khóa, chỉ báo độ dài, không in khóa
  $wellFormed = ($script:SnkKey -match '^snk_[A-Za-z0-9_-]{43}$')
  if ($wellFormed) { Step $true '2. Định dạng khóa' 'snk_ + 43 ký tự.' }
  else { Step $false '2. Định dạng khóa' "Khóa phải bắt đầu bằng snk_ và dài 47 ký tự (đang $($script:SnkKey.Length)). Có thể dán thiếu hoặc thừa ký tự."; return $false }

  # 3) khóa hợp lệ
  try {
    $me = Invoke-SonnestraApi -Method GET -Path '/api/v1/me'
    Step $true '3. Khóa hợp lệ' ("Còn {0} token, chạy cùng lúc tối đa {1} tác vụ." -f $me.credit_balance, $me.max_concurrent)
  } catch { Step $false '3. Khóa hợp lệ' $_.Exception.Message; return $false }

  if ($Deep) {
    try {
      $l = Invoke-SonnestraApi -Method GET -Path '/api/v1/jobs?limit=1'
      Step $true '4. Đọc danh sách tác vụ' ("{0} tác vụ gần nhất." -f @($l.jobs).Count)
    } catch { Step $false '4. Đọc danh sách tác vụ' $_.Exception.Message; $allOk = $false }
    try {
      $png = [Convert]::FromBase64String('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
      $tmp = Join-Path ([IO.Path]::GetTempPath()) ('snk_check_' + [Guid]::NewGuid().ToString('N') + '.png')
      [IO.File]::WriteAllBytes($tmp, $png)
      try { $up = Send-SonnestraReference -Path $tmp } finally { Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue }
      Step $true '5. Tải ảnh tham chiếu' ("Đã nhận " + $up.path)
    } catch { Step $false '5. Tải ảnh tham chiếu' $_.Exception.Message; $allOk = $false }
  }
  if ($allOk) { Write-Host 'Kết nối ổn.' -ForegroundColor Green } else { Write-Host 'Có bước lỗi, xem gợi ý ở trên.' -ForegroundColor Yellow }
  return $allOk
}

# ---------------------------------------------------------------- endpoint

function Get-SonnestraMe { Invoke-SonnestraApi -Method GET -Path '/api/v1/me' }
function Get-SonnestraTokens { Invoke-SonnestraApi -Method GET -Path '/api/v1/tokens' }

function Get-SonnestraJobList {
  param([ValidateRange(1, 100)][int]$Limit = 20, [ValidateSet('queued', 'running', 'done', 'failed', 'cancelled', 'refunded')][string]$Status)
  $q = "?limit=$Limit"; if ($Status) { $q += "&status=$Status" }
  (Invoke-SonnestraApi -Method GET -Path "/api/v1/jobs$q").jobs
}

function Get-SonnestraJob {
  param([Parameter(Mandatory, ValueFromPipelineByPropertyName)][string]$Id)
  process { Invoke-SonnestraApi -Method GET -Path "/api/v1/jobs/$Id" }
}

function Stop-SonnestraJob {
  param([Parameter(Mandatory)][string]$Id)
  Invoke-SonnestraApi -Method POST -Path "/api/v1/jobs/$Id/cancel"
}

function Send-SonnestraReference {
  <#
  .SYNOPSIS
    Tải một ảnh tham chiếu (PNG/JPEG/WebP, tối đa 4 MB). Trả về { path; mime; size }.
  #>
  param([Parameter(Mandatory)][string]$Path)
  $full = (Resolve-Path -LiteralPath $Path).Path
  $len = (Get-Item -LiteralPath $full).Length
  if ($len -gt $script:SnkMaxRefBytes) { throw "Ảnh $([Math]::Round($len / 1MB, 1)) MB, vượt giới hạn 4 MB. Giảm kích thước ảnh rồi tải lại." }
  $b = [IO.File]::ReadAllBytes($full)
  $ct = 'application/octet-stream'
  if ($b.Length -ge 4) {
    if ($b[0] -eq 0x89 -and $b[1] -eq 0x50) { $ct = 'image/png' }
    elseif ($b[0] -eq 0xFF -and $b[1] -eq 0xD8) { $ct = 'image/jpeg' }
    elseif ($b[0] -eq 0x52 -and $b[1] -eq 0x49) { $ct = 'image/webp' }
  }
  if ($ct -eq 'application/octet-stream') { throw "$Path không phải ảnh PNG, JPEG hoặc WebP." }
  Invoke-SonnestraApi -Method POST -Path '/api/v1/uploads/reference' -InFile $full -ContentType $ct
}

function New-SonnestraJob {
  <#
  .SYNOPSIS
    Tạo tác vụ. Chỉ gửi những trường bạn truyền, còn lại dùng mặc định của máy chủ.
    -ReferenceImage nhận đường dẫn ảnh trên máy (tự tải lên, tối đa 3) hoặc path đã tải bằng Send-SonnestraReference.
  .EXAMPLE
    New-SonnestraJob -Kind image -Prompt "Cô gái mặc áo dài trắng bên hồ Tây" -AspectRatio 9:16 -ReferenceImage .\mat.png
  .EXAMPLE
    New-SonnestraJob -Kind video -Prompt "Chú mèo đi dạo trong vườn hoa" -Duration 10s -Service pika
  #>
  param(
    [ValidateSet('video', 'image', 'prompt', 'script')][string]$Kind = 'video',
    [Parameter(Mandatory)][string]$Prompt,
    [ValidateSet('5s', '10s', '15s', '20s', '25s', '30s')][string]$Duration,
    [ValidateSet('9:16', '16:9', '1:1')][string]$AspectRatio,
    [ValidateSet('720p', '1080p')][string]$Resolution,
    [ValidateSet('pika', 'wan', 'ltx')][string]$Service,
    [ValidateSet('text_to_video', 'image_to_video', 'long_video')][string]$Pipeline,
    [ValidateSet('flux', 'qwen')][string]$ImageService,
    [ValidateSet('hd')][string]$ImageSize,
    [string]$Style,
    [string[]]$ReferenceImage
  )
  $body = [ordered]@{ kind = $Kind; prompt = $Prompt }
  if ($Duration) { $body.duration = $Duration }
  if ($AspectRatio) { $body.aspectRatio = $AspectRatio }
  if ($Resolution) { $body.resolution = $Resolution }
  if ($Service) { $body.service = $Service }
  if ($Pipeline) { $body.pipeline = $Pipeline }
  if ($ImageService) { $body.imageService = $ImageService }
  if ($ImageSize) { $body.imageSize = $ImageSize }
  if ($Style) { $body.style = $Style }
  if ($ReferenceImage) {
    if ($ReferenceImage.Count -gt 3) { throw 'Tối đa 3 ảnh tham chiếu.' }
    $paths = @()
    foreach ($ri in $ReferenceImage) {
      if (Test-Path -LiteralPath $ri -PathType Leaf) { $paths += (Send-SonnestraReference -Path $ri).path } else { $paths += $ri }
    }
    $body.referenceImages = $paths
  }
  $r = Invoke-SonnestraApi -Method POST -Path '/api/v1/jobs' -Body $body
  $r.job | Add-Member -NotePropertyName credit_cost -NotePropertyValue $r.credit_cost -Force -PassThru |
    Add-Member -NotePropertyName credit_balance -NotePropertyValue $r.credit_balance -Force -PassThru
}

function Wait-SonnestraJob {
  <#
  .SYNOPSIS
    Chờ tác vụ xong (done) rồi trả về job. Báo lỗi nếu failed/cancelled/refunded hoặc quá thời gian. Poll mỗi >= 5 giây.
  #>
  param(
    [Parameter(Mandatory, ValueFromPipelineByPropertyName)][string]$Id,
    [ValidateRange(5, 120)][int]$PollSeconds = 6,
    [int]$TimeoutMinutes = 40
  )
  process {
    $deadline = (Get-Date).AddMinutes($TimeoutMinutes)
    $last = ''
    while ($true) {
      $j = Get-SonnestraJob -Id $Id
      if ($j.status -ne $last) { Write-Host "Tác vụ $Id : $($j.status)"; $last = $j.status }
      if ($j.status -eq 'done') { return $j }
      if ($j.status -in 'failed', 'cancelled', 'refunded') { throw (New-SnkError "Tác vụ $Id kết thúc với trạng thái $($j.status): $($j.error)" 0 $j.status.ToUpper()) }
      if ((Get-Date) -gt $deadline) { throw (New-SnkError "Chờ quá $TimeoutMinutes phút, tác vụ $Id vẫn ở trạng thái $($j.status). Kiểm tra lại bằng Get-SonnestraJob." 0 'TIMEOUT') }
      Start-Sleep -Seconds $PollSeconds
    }
  }
}

function Save-SonnestraResult {
  <#
  .SYNOPSIS
    Tải file kết quả của tác vụ đã xong. Nhận job từ pipeline (Wait-SonnestraJob | Save-SonnestraResult -OutFile x.mp4).
    Link tải có chữ ký nằm trên máy chủ media nên KHÔNG gửi khóa sang đó.
  #>
  param(
    [Parameter(Mandatory, ValueFromPipelineByPropertyName)][string]$Id,
    [Parameter(Mandatory)][string]$OutFile
  )
  process {
    if (-not $script:SnkBase -or -not $script:SnkKey) { throw 'Chưa kết nối. Chạy Set-SonnestraConnection trước.' }
    $r = Send-SnkRequest -Method GET -Uri ($script:SnkBase + "/api/v1/jobs/$Id/download") -Headers @{ Authorization = "Bearer $($script:SnkKey)" } -TimeoutSec 60
    if ($r.Status -in 301, 302, 303, 307, 308) {
      $loc = $r.Headers['location']
      if (-not $loc) { throw 'Máy chủ không trả link tải.' }
      $full = if ([IO.Path]::IsPathRooted($OutFile)) { $OutFile } else { Join-Path (Get-Location).Path $OutFile }
      $d = Send-SnkRequest -Method GET -Uri $loc -OutFile $full -MaxRedirect 5 -TimeoutSec 600
      if ($d.Status -ne 200 -or -not (Test-Path -LiteralPath $full)) {
        if (Test-Path -LiteralPath $full) { Remove-Item -LiteralPath $full -Force -ErrorAction SilentlyContinue }
        throw (New-SnkError "Tải file thất bại (HTTP $($d.Status)). Link hết hạn sau 10 phút: chạy lại lệnh để lấy link mới." $d.Status 'DOWNLOAD')
      }
      return Get-Item -LiteralPath $full
    }
    $json = ConvertFrom-SnkBody $r
    $code = ''; $msg = ''
    if ($json -and $json.PSObject.Properties['error']) { $code = [string]$json.error.code; $msg = [string]$json.error.message }
    $hint = Get-SnkHint -Status $r.Status -Code $code
    throw (New-SnkError ("Sonnestra API $($r.Status) $code`: $msg" + $(if ($hint) { " | $hint" } else { '' })) $r.Status $code)
  }
}

# ---------------------------------------------------------------- chạy trực tiếp
if ($Check -or $Deep) {
  # Console Windows PowerShell 5.1 mặc định không hiển thị đúng tiếng Việt: ép UTF-8 cho lần chạy -Check.
  try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }
  try {
    $null = Set-SonnestraConnection -BaseUrl $BaseUrl -Key $Key -KeyFile $KeyFile
    $ok = Test-SonnestraConnection -Deep:$Deep
    if (-not $ok) { exit 1 }
  } catch { Write-Host ("[LỖI] " + $_.Exception.Message) -ForegroundColor Red; exit 1 }
} elseif ($BaseUrl -or $Key -or $KeyFile) {
  $null = Set-SonnestraConnection -BaseUrl $BaseUrl -Key $Key -KeyFile $KeyFile
}
