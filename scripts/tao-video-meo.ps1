<#
.SYNOPSIS
  Tạo một video chú mèo qua API Sonnestra, chờ xong rồi tải file về máy.

.DESCRIPTION
  Cần module sonnestra-api.ps1 nằm cùng thư mục. Khóa và địa chỉ đọc từ biến môi trường:
    $env:SONNESTRA_URL = 'https://ten-mien.com'
    $env:SONNESTRA_KEY = 'snk_...'          # lấy từ web: Cài đặt > API key

.EXAMPLE
  .\tao-video-meo.ps1
.EXAMPLE
  .\tao-video-meo.ps1 -Duration 10s -AspectRatio 16:9 -Out .\meo-nang.mp4
#>
[CmdletBinding()]
param(
  [string]$Prompt = 'Một chú mèo cam dễ thương đi dạo trong vườn hoa buổi sáng, ánh nắng nhẹ, quay chậm',
  [ValidateSet('5s', '10s', '15s')][string]$Duration = '5s',
  [ValidateSet('9:16', '16:9', '1:1')][string]$AspectRatio = '9:16',
  [string]$Out = '.\meo.mp4'
)

$ErrorActionPreference = 'Stop'

# Nạp các hàm Sonnestra (dấu chấm ở đầu nghĩa là nạp vào phiên hiện tại)
. (Join-Path $PSScriptRoot 'sonnestra-api.ps1')

# Đọc SONNESTRA_URL và SONNESTRA_KEY từ môi trường
$null = Set-SonnestraConnection

Write-Host 'Đang tạo video chú mèo...'
$job = New-SonnestraJob -Kind video -Prompt $Prompt -Duration $Duration -AspectRatio $AspectRatio
Write-Host "Đã tạo tác vụ $($job.id). Trừ $($job.credit_cost) credit, còn $($job.credit_balance) credit."

# Chờ tới khi xong (hỏi trạng thái mỗi vài giây), rồi tải file về
$file = Wait-SonnestraJob -Id $job.id | Save-SonnestraResult -OutFile $Out
Write-Host "Đã tải xong: $($file.FullName) ($([math]::Round($file.Length / 1KB)) KB)"
