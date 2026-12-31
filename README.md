# MathLand 3D — *THE ZERO PARADOX: Kronik Pulau MathLand*

Interactive 3D educational math island for elementary students (**Grades 1–3, ages 6–9**), built with **Godot Engine 4 (GDScript)** and **Rust (`godot-rust` / GDExtension)** targeting **WebAssembly (HTML5/WASM)** deployment on **Vercel** (`mathland.ohternyatapedia.my.id`).

---

## Implemented Features (Phases 1–5)
- **Live Playable Title Screen (`100%` viewport)**: Real-time day/night cycle (Morning, Day, Golden Hour, Night + Demo Override), moving Pattern Train, Giant Clock synced to device local time, bobbing submarine, clickable Si 0 (`360°` bounce), clickable blocks/trees/clouds, cursor parallax, and smooth zoom into Grade 1/2/3 selection.
- **Free-Roaming 4-District Hub World**: Playable **Si 0** movement (**WASD / Arrow keys** & **click-to-move**), 5 interactive 3D NPCs (*Arsiparis*, *Si 1*, *Penjaga Menara*, *Si 9*, *Pedagang Pasar*), collectible 3D **Lore Log Shards**, **4 Central Harmony Crystal Pedestals**, and clickable **MathMart / Kios Si 0**.
- **All 17 Playable 3D Mini-Games**:
  - **Desa Angka & Operasi** (`#4ADE80`, `#B45309`): *Math Builder*, *Bridge Crossing*, *Number Line Frog*, *Number Parking*, *Fair Share Penguins*.
  - **Menara Logika & Pola** (`#A78BFA`, `#FEF3C7`): *Balance Scale*, *Place Value Elevator*, *Pattern Train*, *Vault Decoder*.
  - **Teluk Geometri & Ukuran** (`#38BDF8`, `#FDE68A`): *Shape Submarine*, *Math Launch*, *Clock Tower*, *Measurement Garden*.
  - **Pasar Dunia Nyata** (`#FB923C`, `#F472B6`): *Ice Cream Shop*, *Fraction Pizzeria*, *Mini Graph Zoo*, *Jump Pad Math*.
- **5-Act Campaign, Quests & 5 Non-Violent Math Duels**: Dual-layer dialogue (`Singkat` / `Lengkap` + 🔊 TTS), **12 Lore Logs** (*Buku Kronik*), **6 Main Quests + 8 Side Quests**, Act IV Moral Choice, **Harmony Bar (`0–100%`)** + 3-streak **`Ledakan Kristal`**, 3-phase *Absolute Null* finale, *Mode Arsiparis*, and secret 17/17 3⭐ Alternate Ending.
- **Dual Currency & MathMart Shop**: Stars (⭐ never spent) + Coins (🪙 strict anti-minus validation), 18 balanced items across 4 categories (live 3D accessories, companions, district decorations, and Parent/Teacher Voucher codes), persisted automatically to `user://save.json` (browser `IndexedDB` on Web).

---

## Architecture & Directory Structure

```text
mathland-3d/
├── vercel.json                              # outputDirectory: web_build + COOP/COEP + WASM MIME
├── scripts/
│   ├── build_desktop.ps1                    # Rust unit tests + Windows .dll sync
│   └── build_web.ps1                        # Rust wasm32-unknown-emscripten + Godot Web export
├── rust_core/                               # GDExtension crate (native + WASM)
│   ├── Cargo.toml                           # experimental-wasm + experimental-wasm-nothreads
│   ├── .cargo/config.toml                   # Emscripten SIDE_MODULE=2 linker flags
│   └── src/
│       ├── lib.rs                           # MathLandCore GodotClass bridge
│       ├── schema.rs                        # Unified JSON catalog loaders & structs
│       ├── economy.rs                       # Dual Currency, MathMart, Daily Missions, Badges, Save JSON
│       ├── question_engine.rs               # All 17 Grade 1-3 generators + Dynamic Difficulty
│       ├── story.rs                         # 5-Act campaign, 12 Lore Logs, 6 Main + 8 Side Quests
│       └── duel.rs                          # 5 Turn-Based Math Duels (Harmony Bar + Crystal Burst)
└── godot_project/                           # Godot 4.3+ (GL Compatibility / WebGL2)
    ├── project.godot
    ├── mathland_core.gdextension            # Desktop + web.release/debug(.nothreads).wasm32
    ├── export_presets.cfg                   # Web preset -> ../web_build/index.html
    ├── data/                                # minigames_catalog, mathmart_catalog, missions_and_badges, story_script
    ├── scenes/                              # title/, hub/, ui/, minigames/ (26 scenes total)
    └── scripts/                             # autoload/, mascot/, world/, minigames/
```

---

## Threading & Browser Storage Architecture
- **Single-Threaded WASM (Default)**: `rust_core/Cargo.toml` (`experimental-wasm-nothreads`) and `godot_project/export_presets.cfg` (`variant/thread_support=false`, `variant/extensions_support=true`) are aligned for maximum browser/Chromebook compatibility. `vercel.json` still sends `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` so switching to multi-threaded export later works immediately.
- **Browser Save Persistence**: `GameManager.gd` writes JSON saves to `user://save.json` with explicit `flush()` + `close()`, which Godot 4 Web automatically persists in browser **`IndexedDB`** (`/userfs`).

---

## Step-by-Step Build & Deployment Guide

### 1. Local Verification & Desktop Build
```powershell
# Run all 20 Rust unit tests + build & sync Windows GDExtension DLL
.\scripts\build_desktop.ps1
```
Open `godot_project/project.godot` in **Godot 4.3+** and press **F5** to play locally.

### 2. Build Rust GDExtension for WebAssembly (`wasm32-unknown-emscripten`)
Install Emscripten SDK once (recommended version `3.1.74` for Godot 4.3+):
```powershell
git clone https://github.com/emscripten-core/emsdk.git C:\emsdk
cd C:\emsdk
.\emsdk install 3.1.74
.\emsdk activate 3.1.74
.\emsdk_env.ps1
```
Then compile and sync `godot_project/bin/web/mathland_core.wasm`:
```powershell
cd "c:\mathland 3d"
.\scripts\build_web.ps1
```

### 3. Export Godot 4 Web Build (`web_build/`)
Make sure **Godot Web Export Templates** are installed (**Editor → Manage Export Templates → Download and Install**), then either:
- **CLI**: `.\scripts\build_web.ps1 -ExportGodot`
- **Godot Editor**: **Project → Export → `Web (Vercel HTML5/WASM)` → Export Project** to `../web_build/index.html`.

### 4. Push to GitHub & Deploy on Vercel (`mathland.ohternyatapedia.my.id`)
1. Test locally with COOP/COEP headers:
   ```powershell
   npx vercel dev
   ```
2. Push to GitHub (`web_build/` is allowed in `.gitignore`, while `rust_core/target/`, `godot_project/.godot/`, and desktop `.dll` binaries remain ignored):
   ```powershell
   git add .
   git commit -m "build: export MathLand 3D WebAssembly bundle"
   git push origin main
   ```
3. **Connect on Vercel**:
   - Import `bprastiya47-lab/mathland-3d` in the Vercel Dashboard.
   - Framework Preset: **Other** (Vercel reads `vercel.json` automatically with `outputDirectory: "web_build"`, COOP/COEP headers, and `application/wasm` MIME type).
   - **Custom Subdomain**: Go to **Project Settings → Domains → Add `mathland.ohternyatapedia.my.id`**, then add the **CNAME** record (`mathland` → `cname.vercel-dns.com`) in your `ohternyatapedia.my.id` DNS provider.
   - Or deploy directly via CLI: `npx vercel --prod`.
