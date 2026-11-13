# build-g2p.ps1 - Windows equivalent of vieneu-g2p-wasm/build_wasm.sh
$ErrorActionPreference = 'Stop'

$Root    = $PSScriptRoot
$G2P     = Join-Path $Root 'vieneu-g2p-wasm'
$Out     = Join-Path $Root 'public\vieneu'
$Target  = 'wasm32-unknown-unknown'
$DictSha = '4346e690d0711ebc5231e7a42c5c88aaf6e40377e894b4617c018fd81c6f4096'

function Require([string]$Cmd, [string]$Hint) {
    if (-not (Get-Command $Cmd -ErrorAction SilentlyContinue)) { throw "Missing '$Cmd'. $Hint" }
}

Require 'cargo'  'Install Rust: winget install Rustlang.Rustup, then reopen PowerShell.'
Require 'rustup' 'Same as above.'

Write-Host '==> rustup target add'
rustup target add $Target
if ($LASTEXITCODE -ne 0) { throw 'rustup target add failed' }

Write-Host '==> cargo build (wasm)'
Push-Location $G2P
try {
    cargo build --release --target $Target --no-default-features --features wasm
    if ($LASTEXITCODE -ne 0) { throw 'cargo build failed' }
} finally {
    Pop-Location
}

$Wasm = Join-Path $G2P "target\$Target\release\sea_g2p_rs.wasm"
if (-not (Test-Path $Wasm)) { throw "Missing $Wasm" }

$Tmp = Join-Path $env:TEMP ('g2p-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $Tmp | Out-Null
try {
    $DictSrc = Join-Path $G2P 'python\sea_g2p\sea_g2p.bin'
    if (-not (Test-Path $DictSrc)) {
        Require 'python' 'Install Python 3 (winget install Python.Python.3.12).'
        Write-Host '==> pip download sea-g2p==0.10.0 (wheel only)'
        python -m pip download 'sea-g2p==0.10.0' --no-deps -d (Join-Path $Tmp 'wheel')
        if ($LASTEXITCODE -ne 0) { throw 'pip download failed' }

        $wheels = @(Get-ChildItem (Join-Path $Tmp 'wheel') -Filter 'sea_g2p-*.whl')
        if ($wheels.Count -ne 1) { throw "Expected one sea_g2p wheel, found $($wheels.Count)" }

        # A .whl is a zip archive; rename it so Expand-Archive accepts it.
        $zip = Join-Path $Tmp 'sea_g2p.zip'
        Copy-Item $wheels[0].FullName $zip
        Expand-Archive -Path $zip -DestinationPath (Join-Path $Tmp 'extract')
        $DictSrc = Join-Path $Tmp 'extract\sea_g2p\sea_g2p.bin'
    }

    $sha = (Get-FileHash $DictSrc -Algorithm SHA256).Hash.ToLower()
    if ($sha -ne $DictSha) {
        Write-Warning "sea_g2p.bin sha256 is $sha (expected $DictSha). Continuing with this file."
    }

    New-Item -ItemType Directory -Force -Path $Out | Out-Null
    Copy-Item $Wasm (Join-Path $Out 'sea_g2p.wasm') -Force
    Copy-Item $DictSrc (Join-Path $Out 'sea_g2p.bin') -Force
} finally {
    Remove-Item $Tmp -Recurse -Force -ErrorAction SilentlyContinue
}

Write-Host '==> wrote:'
Get-ChildItem $Out -Filter 'sea_g2p.*' | Format-Table Name, Length