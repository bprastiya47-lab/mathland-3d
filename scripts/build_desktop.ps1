# Build & sync Rust GDExtension for Godot 4 on Windows (Desktop)
$ErrorActionPreference = "Stop"

if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    $env:PATH = "$env:USERPROFILE\.cargo\bin;$env:PATH"
}

Write-Host "==> Running Rust unit tests..." -ForegroundColor Cyan
cargo test --manifest-path "$PSScriptRoot\..\rust_core\Cargo.toml" -- --nocapture

Write-Host "==> Building Rust GDExtension (debug)..." -ForegroundColor Cyan
cargo build --manifest-path "$PSScriptRoot\..\rust_core\Cargo.toml"

$destDir = "$PSScriptRoot\..\godot_project\bin\windows"
New-Item -ItemType Directory -Force -Path $destDir | Out-Null
Copy-Item "$PSScriptRoot\..\rust_core\target\debug\mathland_core.dll" "$destDir\mathland_core.dll" -Force

Write-Host "==> Done! Updated godot_project/bin/windows/mathland_core.dll" -ForegroundColor Green
