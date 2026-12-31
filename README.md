# MathLand 3D — Phase 1 Foundation

Interactive 3D educational math island for elementary students (Grades 1–3, ages 6–9), built with **Godot Engine 4 (GDScript)** for the 3D low-poly wooden-toy world and **Rust (`godot-rust` / GDExtension)** compiled to **WebAssembly** for Vercel deployment.

---

## Directory Structure

```text
mathland-3d/
├── vercel.json                            # Vercel HTML5/WASM hosting (COOP/COEP + WASM MIME)
├── rust_core/                             # Rust GDExtension crate (pure logic + Godot bridge)
│   ├── Cargo.toml
│   ├── .cargo/config.toml                 # wasm32-unknown-emscripten side-module linker flags
│   └── src/
│       ├── lib.rs                         # MathLandCore GodotClass bridge
│       ├── economy.rs                     # Dual Currency, MathMart Shop, Daily Missions, Badges, Save JSON
│       └── question_engine.rs             # 4 Districts / 17-Game Registry, Dynamic Difficulty, Bridge Crossing & Math Builder
└── godot_project/                         # Godot 4.3+ visual & scene engine (GL Compatibility / WebGL2)
    ├── project.godot
    ├── mathland_core.gdextension
    ├── export_presets.cfg
    ├── scenes/title/TitleScreen.tscn      # Live playable 100%-viewport Title Screen
    ├── scripts/
    │   ├── autoload/
    │   │   ├── DayNightCycle.gd           # Real-time local clock + Demo Override toggle
    │   │   ├── AudioManager.gd            # Adaptive Time-of-Day + District BGM & child-friendly SFX
    │   │   └── GameManager.gd             # Rust MathLandCore bridge, Save/Load, TTS, HUD hooks
    │   ├── mascot/Si0Mascot.gd            # Procedural 3D Torus Si 0 + 360° squash-and-stretch jump + night glow
    │   └── world/TitleIslandController.gd # Parallax, micro-interactions, real-time Giant Clock, MULAI zoom
    └── assets/                            # Audio (BGM/SFX), 3D models, materials
```

---

## Step-by-Step Local Verification & Build Guide

### Prerequisites
1. **Rust Toolchain** (`rustup`):
   ```bash
   rustup toolchain install stable
   rustup toolchain install nightly
   rustup component add rust-src --toolchain nightly
   rustup target add wasm32-unknown-emscripten --toolchain nightly
   ```
2. **Emscripten SDK (`emsdk`)** (match your Godot 4.3+ export template, e.g. `3.1.74`):
   ```bash
   git clone https://github.com/emscripten-core/emsdk.git
   cd emsdk
   ./emsdk install 3.1.74
   ./emsdk activate 3.1.74
   # On Windows PowerShell:
   .\emsdk_env.ps1
   # On macOS/Linux:
   source ./emsdk_env.sh
   ```
3. **Godot Engine 4.3+** (Standard build) + **Web Export Templates** installed via **Editor → Manage Export Templates**.

---

### Step 1 — Run Pure Rust Unit Tests
Verify Dual Currency anti-minus protection, MathMart shop validation, Daily Missions reset, JSON Save/Load, Grade 1–3 scaling, Dynamic Difficulty (auto-lower after 2 consecutive wrongs), *Bridge Crossing*, and *Math Builder*:
```bash
cd rust_core
cargo test -- --nocapture
```

### Step 2 — Build Native GDExtension & Sync to `godot_project/bin/`
Compile the local desktop library and copy it into `godot_project/bin/windows/` (on Windows, just run the helper script):
```powershell
.\scripts\build_desktop.ps1
```
Or manually:
```bash
cd rust_core
cargo build
# Copy target/debug/mathland_core.dll -> godot_project/bin/windows/mathland_core.dll
```
Then open `godot_project/project.godot` in **Godot 4.3+** and press **F5** (`Play`).
You should see:
- `[GameManager] Rust MathLandCore GDExtension loaded successfully.` in the Output console.
- The live 3D island with moving Pattern Train, rotating windmill, Giant Clock synced to your computer's local time, bobbing submarine, clickable Si 0 (`boing` 360° jump), clickable number blocks (`pop`), clickable clouds/trees, cursor parallax, and the **Demo Time-of-Day** toggle in the top bar.

### Step 3 — Build Rust GDExtension for WebAssembly (HTML5)
Activate `emsdk_env` in your terminal first, then compile the WASM side module and copy it to `godot_project/bin/web/`:
```bash
cd rust_core
cargo +nightly build --release -Zbuild-std --target wasm32-unknown-emscripten
mkdir -p ../godot_project/bin/web
cp target/wasm32-unknown-emscripten/release/mathland_core.wasm ../godot_project/bin/web/mathland_core.wasm
```
`godot_project/mathland_core.gdextension` binds `web.release.wasm32` directly to `res://bin/web/mathland_core.wasm` so Godot Web Export bundles it cleanly.

### Step 4 — Export Godot Project to `web_build/`
Either use **Godot Editor → Project → Export → Web (Vercel HTML5/WASM) → Export Project**, or via CLI:
```bash
godot --headless --path godot_project --export-release "Web (Vercel HTML5/WASM)" ../web_build/index.html
```

### Step 5 — Preview Locally with Cross-Origin Isolation Headers
Browsers block `file://` WASM loading. Serve `web_build/` with COOP/COEP headers locally (e.g., via Vercel CLI):
```bash
npx vercel dev
```
Or deploy directly to Vercel:
```bash
npx vercel --prod
```
`vercel.json` is pre-configured with `outputDirectory: "web_build"`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp`, and `application/wasm` headers.
