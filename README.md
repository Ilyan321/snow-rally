# Snow Rally

Small open-world snow rally game. Free-roam a 1.2 km snow valley, drive to gold markers, accept challenges, level up, buy and modify cars, come home to your chalet and garage.

Status: realism loop 1 + phases 6-10 deployed at https://snow-rally.vercel.app. Remaining: mobile/perf polish, balance QA, launch. Quality rule: v1 must be made perfectly, not excused as just v1.

## Folder
- `docs/PLAN.md` — full game plan (map, cars, home/garage/save, challenges/levels, graphics checklist)
- `docs/BUILD_PLAN.md` — step-by-step phase-by-phase build procedure with checkpoints
- `docs/TECH_STACK.md` — entire tech stack for the realistic look in the concept pics
- `assets/concept/` — concept images: open world, white G-style SUV, world map, home/garage, challenge HUD
- `src/` — game code goes here when build starts
- `public/` — static assets (HDRI, textures, audio) when build starts

## Core decisions
- Engine: Three.js (WebGL2) + TypeScript + Vite
- First car: white boxy luxury off-road SUV, Mercedes G-Class shape, fictional name Alpen G Offroad, no badge
- Map: village centre, frozen lake west, pine forest east, mountain pass north, quarry northwest, river/bridge southeast
- Minimap at top of HUD; click/tap or M opens full map; click any location/marker to set GPS route like Google Maps/GTA
- Save: localStorage, GTA-style, name input at start, Continue spawns at home
