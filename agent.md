# Repository Agent Ledger — Deep Vein (`deep-vein`)

> Single-file orientation ledger for any AI agent or developer working on this repository.

## 1. Repository & Contact Metadata
- **Project Name:** Deep Vein — 3D Minecraft-Style Quarry & Adaptive Cavern Game
- **GitHub Repository:** `https://github.com/ayushkushwaha020/Deep-Vein`
- **Remote (`origin`):** `https://github.com/ayushkushwaha020/Deep-Vein.git`
- **Active Branch:** `main`
- **Owner / Maintainer Contact:** `Ayush Kushwaha <ayushkush880@gmail.com>`
- **Local Workspace Path:** `F:\anti gravity\deep-vein`
- **Initial Creation Date:** `2026-12-06`

---

## 2. Commit History & Count
- **Total Commits:** `1`
- **Recorded History:**
  1. `HEAD` (`feat: initialize Deep Vein 3D Minecraft-style quarry game with Adaptive AI Miner`) | `2026-12-06` | `Ayush Kushwaha <ayushkush880@gmail.com>` | Complete initial release featuring `NearestFilter` Minecraft pixel ore blocks & smelter brickwork, GLSL lava trench shader, 4 switchable voxel Miners (`C`), 5 tools (`Iron Pickaxe` through `Diamond Bore Titan`), `Chain-Blast 1/2/3`, stalactite cave-in & magma geyser hazards, looping rail toss `[G]`, and `AdaptiveDirector` continuous learner + AI Auto-Miner Pilot `[R]`.

---

## 3. Commands Used
```bash
npm install
npx tsc -b
npx tsc --noEmit -p tsconfig.test.json
npm run dev -- --port 5173
npm run build
```

---

## 4. Render Deployment Configuration
- **Blueprint:** `render.yaml` (`static` site named `deep-vein`, `npm ci && npm run build`, publish `dist`, SPA fallback + strict security/CSP/caching headers).

---

## 5. Architecture & File Map
- `src/engine/DeepVeinScene.ts` — Main Three.js loop, instanced ore meshes per ore kind, `2048px` shadows, cavern lighting, rail toss physics, `Chain-Blast` solving, FOV/POV camera modes, and `localStorage` persistence (`deep_vein_save_v1`).
- `src/engine/AdaptiveDirector.ts` — Online telemetry learner tracking ore throughput, rare yields, and hazard dodges to scale Geode spawns + drive the autonomous AI Pilot `[R]`.
- `src/engine/mineField.ts` — Concentric 6-depth spatial grid (`MineField`), directional `Chain-Blast (1/2/3)` solver, Starlight Geode crystallization, and fossil relics.
- `src/engine/CavernHazard.ts` — Falling ceiling stalactite warnings + erupting magma geyser counterplay.
- `src/engine/voxelMineProps.ts` & `src/engine/proceduralTextures.ts` — `MinerRig`, brick Blast Smelter + animated Mine-Cart loop rail, GLSL lava trench, `SmelterDisplayBoard`, and `16x16` Minecraft pixel textures.
- `src/components/` — `HUD.tsx`, `ShopModal.tsx`, `JournalModal.tsx`, `MobileControls.tsx`, `ToastFeed.tsx`.
- `src/engine/__tests__/mineField.test.ts` — Unit tests for `Chain-Blast` and `AdaptiveDirector`.
