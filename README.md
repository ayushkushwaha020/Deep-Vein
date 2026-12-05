# Deep Vein

A 3D Minecraft-style Quarry Mining, Chain-Blast & Adaptive AI Cavern browser game built with **Three.js**, **React**, **TypeScript**, and **Tailwind CSS**.

## Features
- **Complete Minecraft Voxel Graphics:** `16x16` `NearestFilter` pixel-art ore blocks (`Coal`, `Copper`, `Gilded Quartz`, `Amethyst Crystal`, `Mythril`, `Starlight Geode`), brick **Blast Smelter**, looping wooden/steel **Mine-Cart Rails**, flickering torches, and GLSL animated molten **Lava Trench Shader**.
- **Adaptive Continuously Learning AI (`AdaptiveDirector` + `[R]` AI Pilot):** Learns from your mining pace, Chain-Blast clusters, and hazard dodges to dynamically tune **Starlight Geode** spawn boosts & **Vein Rush** waves—and powers an optional **Autonomous AI Miner (`[R]`)** that routes to high-utility ore clusters, evades cave-ins, and smelts/tosses ores nonstop!
- **Upgradeable `Chain-Blast` (1/2/3):** Single-block mining at start; unlock `Chain-Blast I / II / III` in the Skills Journal to crack `+1`, `+2`, or `+3` surrounding ore blocks.
- **Cave-In & Magma Geyser Hazards:** Dodge `1.85s` falling stalactite warning squares or strike erupting **Magma Geysers** directly to seal them for cash, XP & Fever refreshes.
- **Manual Smelter Haul & Rail Toss `[G]`:** Carry stacked ore cubes in your satchel to the **Blast Smelter `[F]`** or chuck ores onto the looping Mine-Cart rails `[G]`.
- **4 Switchable Miners (`[C]`), 5 Pickaxes/Drills, 3 Foundry Upgrades & 6 Cavern Depths.**

## Controls
- **Move / Sprint:** `WASD` / `Arrow Keys` + `Shift`
- **Mine / Seal Geyser:** Hold `Left Mouse` / `E` (Desktop) or **HOLD MINE** (Mobile)
- **Deliver to Smelter / Toss to Rail:** `F` / `G`
- **Adaptive AI Auto-Miner:** `R`
- **Seismic Surge:** `Q` (when unlocked) | **Switch Miner:** `C` | **POV:** `1` / `2` / `3` / `V`
- **Shop:** `B` | **Skills & AI Telemetry:** `J` | **Mute:** `M`

## Local Development
```bash
npm ci
npx tsc -b
npm test
npm run dev -- --port 5173
```
