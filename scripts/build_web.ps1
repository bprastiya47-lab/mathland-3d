<#
.SYNOPSIS
    Build MathLand 3D Rust GDExtension to WebAssembly (wasm32-unknown-emscripten)
    and sync mathland_core.wasm into godot_project/bin/web/ for Godot 4 Web Export & Vercel.

.DESCRIPTION
    Prerequisites:
      1. Rust nightly + rust-src + wasm32-unknown-emscripten target:
           rustup toolchain install nightly
           rustup component add rust-src --toolchain nightly
           rustup target add wasm32-unknown-emscripten --toolchain nightly
      2. Emscripten SDK (emsdk) activated in this shell (e.g. 3.1.74 for Godot 4.3+):
           git clone https://github.com/emscripten-core/emsdk.git
           cd emsdk; .\emsdk install 3.1.74; .\emsdk activate 3.1.74; .\emsdk_env.ps1
      3. Godot 4.3+ Web Export Templates installed (Editor -> Manage Export Templates).

.PARAMETER DebugBuild
    Build the debug WASM profile instead of release.

.PARAMETER ExportGodot
    Also invoke Godot CLI headless to export ../web_build/index.html after compiling WASM.
#>
param(
    [switch]$DebugBuild,
    [switch]$ExportGodot
)

$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path "$PSScriptRoot\.."
$RustDir  = Join-Path $RepoRoot "rust_core"
$GodotDir = Join-Path $RepoRoot "godot_project"
$WebBin   = Join-Path $GodotDir "bin\web"
$WebBuild = Join-Path $RepoRoot "web_build"

if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    $env:PATH = "$env:USERPROFILE\.cargo\bin;$env:PATH"
}

Write-Host "=== MathLand 3D - WebAssembly (HTML5/WASM) Build ===" -ForegroundColor Cyan

# 1. Verify rustup & nightly toolchain
if (-not (Get-Command rustup -ErrorAction SilentlyContinue)) {
    Write-Error "rustup tidak ditemukan. Pasang Rust terlebih dahulu dari https://rustup.rs"
    exit 1
}

$toolchains = (rustup toolchain list) -join "`n"
if ($toolchains -notmatch "nightly") {
    Write-Host "==> Installing Rust nightly toolchain + rust-src + wasm32-unknown-emscripten..." -ForegroundColor Yellow
    rustup toolchain install nightly --profile minimal --component rust-src --target wasm32-unknown-emscripten
} else {
    $targets = (rustup target list --installed --toolchain nightly) -join "`n"
    if ($targets -notmatch "wasm32-unknown-emscripten") {
        Write-Host "==> Adding wasm32-unknown-emscripten target (nightly)..." -ForegroundColor Yellow
        rustup component add rust-src --toolchain nightly
        rustup target add wasm32-unknown-emscripten --toolchain nightly
    }
}

# 2. Verify Emscripten SDK (`emcc`)
if (-not (Get-Command emcc -ErrorAction SilentlyContinue)) {
    Write-Host ""
    Write-Host "[BLOCKED] Emscripten SDK (emcc) belum aktif di terminal ini!" -ForegroundColor Red
    Write-Host "Langkah pasang & aktifkan Emscripten (cukup sekali):" -ForegroundColor Yellow
    Write-Host "  git clone https://github.com/emscripten-core/emsdk.git C:\emsdk"
    Write-Host "  cd C:\emsdk"
    Write-Host "  .\emsdk install 3.1.74"
    Write-Host "  .\emsdk activate 3.1.74"
    Write-Host "  .\emsdk_env.ps1"
    Write-Host "Lalu jalankan ulang: .\scripts\build_web.ps1" -ForegroundColor Cyan
    exit 1
}

Write-Host "==> Emscripten detected: $((Get-Command emcc).Source)" -ForegroundColor Green

# 3. Compile rust_core for wasm32-unknown-emscripten (single-threaded gdext)
#    Linker flags are pre-configured in rust_core/.cargo/config.toml:
#    -sSIDE_MODULE=2, -sSUPPORT_LONGJMP=wasm, +bulk-memory,+mutable-globals, -Zlink-native-libraries=no
$profileDir = if ($DebugBuild) { "debug" } else { "release" }
$cargoArgs = @("+nightly", "build")
if (-not $DebugBuild) {
    $cargoArgs += "--release"
}
$cargoArgs += @("-Zbuild-std", "--target", "wasm32-unknown-emscripten")

Write-Host "==> Compiling rust_core ($profileDir) for wasm32-unknown-emscripten..." -ForegroundColor Cyan
Push-Location $RustDir
try {
    & cargo @cargoArgs
    if ($LASTEXITCODE -ne 0) {
        throw "cargo build wasm32-unknown-emscripten gagal dengan kode $LASTEXITCODE"
    }
} finally {
    Pop-Location
}

# 4. Copy resulting .wasm to exact path referenced by godot_project/mathland_core.gdextension
$wasmSrc = Join-Path $RustDir "target\wasm32-unknown-emscripten\$profileDir\mathland_core.wasm"
if (-not (Test-Path $wasmSrc)) {
    Write-Error "File WASM tidak ditemukan di: $wasmSrc"
    exit 1
}

New-Item -ItemType Directory -Force -Path $WebBin | Out-Null
$wasmDest = Join-Path $WebBin "mathland_core.wasm"
Copy-Item $wasmSrc $wasmDest -Force

$sizeMB = [math]::Round((Get-Item $wasmDest).Length / 1MB, 2)
Write-Host "==> Synced WASM GDExtension -> godot_project/bin/web/mathland_core.wasm ($sizeMB MB)" -ForegroundColor Green

# 5. Optional automated Godot 4 Web Export
if ($ExportGodot) {
    $godotBin = Get-Command godot -ErrorAction SilentlyContinue
    if (-not $godotBin) {
        $found = Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\GodotEngine.GodotEngine*" -Recurse -Filter "*console.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($found) { $godotExe = $found.FullName }
    } else {
        $godotExe = $godotBin.Source
    }

    if (-not $godotExe) {
        Write-Warning "Godot CLI tidak ditemukan. Silakan buka godot_project/project.godot di Godot Editor -> Project -> Export -> Web (Vercel HTML5/WASM)."
        exit 0
    }

    New-Item -ItemType Directory -Force -Path $WebBuild | Out-Null
    $exportOut = Join-Path $WebBuild "index.html"
    $exportFlag = if ($DebugBuild) { "--export-debug" } else { "--export-release" }
    Write-Host "==> Exporting Godot Web build -> web_build/index.html..." -ForegroundColor Cyan
    & $godotExe --headless --path $GodotDir $exportFlag "Web (Vercel HTML5/WASM)" $exportOut
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "Godot Web export gagal. Pastikan Export Templates sudah terpasang di Godot Editor (Editor -> Manage Export Templates)."
        exit $LASTEXITCODE
    }
    Write-Host "==> Web export selesai di web_build/! Siap preview (npx vercel dev) atau deploy (npx vercel --prod)." -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "Langkah selanjutnya:" -ForegroundColor Cyan
    Write-Host "  1. Export di Godot Editor: Project -> Export -> 'Web (Vercel HTML5/WASM)' -> ../web_build/index.html"
    Write-Host "     (atau jalankan: .\scripts\build_web.ps1 -ExportGodot)"
    Write-Host "  2. Preview lokal: npx vercel dev"
    Write-Host "  3. Deploy ke Vercel (mathland.ohternyatapedia.my.id): npx vercel --prod"
}
