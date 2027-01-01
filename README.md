# MathLand 3D — *THE ZERO PARADOX: Kronik Pulau MathLand*

Interactive 3D educational math adventure for elementary students (**Grades 1–3, ages 6–9**), powered by **React Three Fiber (Three.js) + Vite + Tailwind CSS** and a tiny **Rust WebAssembly (`wasm-bindgen`)** core, deployed on **Vercel** (`mathland-3d.vercel.app` / `mathland.ohternyatapedia.my.id`).

---

## Architecture

- **`rust_core/` (`wasm-bindgen` -> `470 KB` optimized WASM):**
  - `src/schema.rs`: Catalog schemas & JSON loaders.
  - `src/economy.rs`: Dual Currency (`Stars` progress & `Coins` spending, strict anti-minus validation), 18-item MathMart shop, daily missions, badges, and JSON save/load (`export_save_json` / `import_save_json`).
  - `src/question_engine.rs`: Adaptive math generator & validator across Grades 1–3 for all **17 mini-games** (drops difficulty softly after 2 consecutive wrongs).
  - `src/story.rs`: *The Zero Paradox* 5-Act campaign, 4 Harmony Crystals, 12 collectible Lore Logs, `Short`/`Full` dialogue modes, Act IV Moral Choice, and Main/Side Quests.
  - `src/duel.rs`: 5 non-violent Turn-Based Math Duels with 0–100% Harmony Bars, 3-streak `Ledakan Kristal`, and 3-phase *Absolute Null* finale.
- **`web/` (Vite + React + TypeScript + Tailwind CSS + React Three Fiber):**
  - Cozy Matte Clay / Wooden-Toy 3D aesthetic (`AtmosphereRig`, selective Bloom, ACES tone mapping, real-time `DayNightCycle` + Demo toggle, custom animated `StylizedWater` shader with shoreline foam rings).
  - **Si 0 Mascot (`Si0Mascot3D`)** with live 3D accessories & orbiting companions equipped from MathMart.
  - **Zero broken emoji tofu boxes:** Crisp `lucide-react` vector icons, **Fredoka** + **Nunito** typography, glassmorphic frosted pill HUD, and `framer-motion` transitions.
  - Web Audio API procedural synthesizer + Indonesian Web Speech API (`id-ID`) TTS + `localStorage` persistence (`mathland_3d_save_v1`).
- **`godot_project/`:** Archived original Godot 4 prototype & canonical JSON data references (`minigames_catalog.json`, `mathmart_catalog.json`, `missions_and_badges.json`, `story_script.json`).

---

## Build & Development Commands

### 1. Run Rust Core Unit Tests
```powershell
cd "c:\mathland 3d\rust_core"
cargo test
```

### 2. Compile Rust Core to WebAssembly (`web/src/wasm/`)
Requires `wasm32-unknown-unknown` target and `wasm-pack`:
```powershell
cd "c:\mathland 3d"
.\scripts\build_wasm.ps1
```

### 3. Run or Build the Web Frontend (`web/`)
```powershell
cd "c:\mathland 3d\web"
npm install
npm run dev      # Local development server
npm run build    # TypeScript check (`tsc --noEmit`) + production Vite bundle (`web/dist`)
```

### 4. Vercel Deployment
`vercel.json` is preconfigured with:
- `installCommand`: `cd web && npm install`
- `buildCommand`: `cd web && npm run build`
- `outputDirectory`: `web/dist`
- `Content-Type: application/wasm` header for `*.wasm` files and SPA rewrites.

## Arsitektur
- Logika inti (soal, duel, ekonomi, cerita): Rust, di-compile ke WASM (`rust_core/`).
- Tampilan (UI dan dunia 3D): TypeScript + React (`web/`).
- Statistik bahasa GitHub diatur lewat `.gitattributes` untuk menonjolkan inti Rust.
