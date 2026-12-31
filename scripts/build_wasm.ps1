# Build MathLand 3D Rust Core -> WebAssembly (wasm-bindgen) for Vite/React frontend
$ErrorActionPreference = "Stop"

$env:PATH = "$env:USERPROFILE\.cargo\bin;" + $env:PATH
$rootDir = Split-Path -Parent $PSScriptRoot
$rustDir = Join-Path $rootDir "rust_core"
$outDir = Join-Path $rootDir "web\src\wasm"

Write-Host "[1/3] Checking wasm32-unknown-unknown target..."
$targets = (rustup target list --installed) -join "`n"
if ($targets -notmatch "wasm32-unknown-unknown") {
    Write-Host "Installing wasm32-unknown-unknown target..."
    rustup target add wasm32-unknown-unknown
}

Write-Host "[2/3] Building mathland_core WASM..."
Push-Location $rustDir
try {
    if (Get-Command wasm-pack -ErrorAction SilentlyContinue) {
        wasm-pack build --target web --release --out-dir $outDir --out-name mathland_core
    } else {
        Write-Host "wasm-pack not found; using cargo + wasm-bindgen CLI..."
        cargo build --release --target wasm32-unknown-unknown
        New-Item -ItemType Directory -Force -Path $outDir | Out-Null
        wasm-bindgen --target web --out-dir $outDir --out-name mathland_core "target\wasm32-unknown-unknown\release\mathland_core.wasm"
    }
} finally {
    Pop-Location
}

Write-Host "[3/3] Cleaning up nested .gitignore inside web/src/wasm..."
$wasmGitignore = Join-Path $outDir ".gitignore"
if (Test-Path $wasmGitignore) {
    Remove-Item -Force $wasmGitignore
}

Write-Host "Done! WASM artifacts ready in $outDir"
Get-ChildItem $outDir | Format-Table Name, Length -AutoSize
