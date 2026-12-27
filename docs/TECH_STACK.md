# Snow Rally — Entire Tech Stack

Goal: as realistic as the concept pics, in a browser, smooth on desktop and playable on a mid Android phone. Honest framing: concept pics are the mood target. Browser v1 uses every technique below to get stylised-realistic 3D that reads as the same game. It will not be photoreal AAA; no web game is. The gap is closed with lighting, materials, fog, particles and colour grade, not raw polygon count.

## 1. Core
- TypeScript + Vite: fast dev, typed game code, clean build for Vercel/GitHub. If built first as a Muse Space, same code structure in plain JS modules, ported 1:1.
- Three.js on WebGL2: renderer, scene graph, PBR materials, shadows, instancing, post-processing.
- Custom game loop: fixed-timestep physics (120 Hz substeps) + interpolated rendering, so handling feels same at 30/60/144 fps.

## 2. World building
- Terrain: heightmap mesh generated from procedural noise (simplex/fBm), carved flat along road splines, village, lake and quarry. Vertex colours + splat blending for snow/ice/rock/gravel.
- Roads: spline ribbons (Catmull-Rom) draped on terrain, packed-snow PBR texture, snowbank edge geometry, junction signs, chevron boards.
- Buildings: ~6 chalet variants built from boxes/prisms with wood/stone/roof PBR textures, emissive warm windows, chimney smoke. Home + garage are hero models, more detail.
- Vegetation/rocks/lamps/fences: InstancedMesh (thousands of pines in a few draw calls), distance LOD, wind sway in vertex shader.
- Cars: hand-built low-poly models per car (body panels, wheels, lights, glass, spoiler/rack/snorkel parts as separate meshes so mods swap visibly). Clearcoat paint material for that showroom shine.

## 3. Materials — the realistic surface stack
Every surface gets a PBR set, generated procedurally on canvas at load (no heavy downloads) or baked textures in public/:
- Albedo (colour), Normal map (surface detail: snow crust, ice cracks, wood grain, rock, tyre tread)
- Roughness map (ice shiny low, packed snow medium, deep snow/wood rough high)
- Ambient occlusion map (crevices, under eaves, wheel arches) + baked vertex AO
- Metalness where needed (car paint flake, chrome, garage door)
- Snow sparkle: procedural noise glints in custom shader chunk, sparkles as camera moves
- Subsurface scattering fake: backlit translucency term for snowbanks so sun through snow glows warm

## 4. Lighting and sky
- HDRI sky: procedural sky dome + PMREM environment map for image-based lighting on paint/ice/glass; sun disc position matches directional light. Small real .hdr file optional if size stays sane.
- Sun: DirectionalLight with PCFSoft soft shadows, shadow camera follows player (crisp near car, cheap far away).
- Hemisphere/ambient fill from sky colours; warm point lights in village lamps, home windows, garage interior (few, pooled).
- Fog: exponential height-ish fog for valley depth, denser at dusk/night and on pass.
- Volumetric light fake: sun shaft sprites/cones through pines, headlight cones at night, light spill decals under lamps. True volumetrics too heavy for web v1.
- Day/dusk/night: sky, sun, fog, lamp/headlight states swap as presets; sleep at home changes time.

## 5. Reflections and water/ice
- Planar reflection on frozen lake (Reflector-style mirrored render), quality-gated Ultra/High.
- Balanced tier: environment-map reflection + roughness variation on ice, still looks icy, half the cost.
- River: animated normal-map flow shader, fresnel reflection from env map.

## 6. Particles and weather
- GPU points systems: falling snow (camera-wrapped volume), tyre spray/roost (velocity + surface colour), exhaust vapour, chimney smoke, checkpoint confetti of snow.
- Tyre tracks: fading ribbon/decals behind wheels, darker packed line in snow.
- Wind gusts: particle drift + tree sway + audio, stronger on pass/summit.

## 7. Post-processing (EffectComposer)
- ACES filmic tone mapping + exposure control
- Colour grade pass: warm highlights, cool shadows, slight vignette, matching concept pics
- SSAO ambient occlusion (Ultra only)
- Subtle bloom for lamps/headlights/sun glints (kept low, no glow slop)
- Motion blur: speed-based, subtle, optional, off on Balanced
- FXAA/MSAA anti-aliasing depending on tier; DPR capped per tier (Ultra 2, High 1.75, Balanced 1.5)

## 8. Physics and handling
- Custom arcade-sim vehicle model, no heavy engine: per-wheel raycast suspension, tyre grip curves per surface (packed snow/ice/deep snow/gravel/wood), drift angle vs travel direction, counter-steer, handbrake rear lock, weight transfer visuals, airborne over crests, snowbank drag.
- Collision: terrain height sampling + simple colliders (boxes/cylinders) for buildings, trees near road, rocks, bridge, garage walls/door. Spatial grid so checks stay cheap.
- Garage door: proximity trigger + animated roller door mesh + interior light + collision toggles with door state.

## 9. Map, minimap and GPS (Google Maps / GTA style)
- Road network stored as a graph: nodes at junctions/POIs, edges are road splines with length/surface. Same graph builds roads, pacenotes and GPS.
- Pathfinding: A* over road graph from nearest node to destination node; route drawn as gold line on minimap + full map, with distance remaining and ETA from route length and average speed. Off-road destination: route to nearest road point, then dashed straight line to pin.
- Minimap: top-left of HUD (moved from bottom per Ilyan), circular, canvas-rendered from same map data (roads, lake, forest, markers, player arrow, route). Click/tap minimap or press M to open full map.
- Full map: pan/zoom, click any challenge marker, POI or free location to drop pin and set route; click again or Clear to remove. Fast travel buttons for home/discovered viewpoints. Zone labels, compass, scale bar, challenge list panel with medal state.
- In-world guidance: gold flag + distance at destination, small turn arrow on minimap when junction near, optional route line projected on road edge (toggle, off by default for realism).

## 10. UI
- HTML/CSS overlay on canvas (crisp text, easy layout), flat ivory/charcoal/muted-gold, sharp sans, tabular numbers. No gradients/glow/cluttered cards.
- Screens: title/name input, HUD, full map, garage (buy/modify/paint/tyres), challenge briefing/results, pause/settings, home interior prompts.
- Touch controls: steer left/right, gas/brake pedals, handbrake, map tap; multi-touch. Keyboard WASD/arrows, space handbrake, E interact, M map, R reset, P pause.

## 11. Audio
- WebAudio synthesized: engine (oscillator + filter, per-car character), wind, snow/ice tyre noise, spray, door motor, checkpoint/medal stingers, UI clicks. Optional ambient music loop generated/recorded later. Mute + volume in settings. Starts after first interaction (browser rule).

## 12. Save and data
- localStorage save: profile name, level/XP/credits, cars + mods, medals/bests, collectibles, home/garage state, settings, time of day. Versioned schema + export/import backup. Autosave + manual save at home.
- Later optional: Supabase account cloud save + leaderboard (client times untrusted, casual only).

## 13. Performance strategy
- Instancing, LOD, pooled particles/lights, texture atlases, generated textures, capped DPR, quality tiers Ultra/High/Balanced auto-detected.
- Targets: 60 fps desktop, stable 30+ mid Android. Small map (1.2 km) is the performance cheat: everything can be dense and polished.

## 14. Hosting and repo
- Vercel deploy (connected), GitHub repo under Ilyan321 when build starts. Muse Space version shareable in chat/Library.
- Testing: handling feel, GPS routes to every marker, save/load, garage door, challenge medals, mobile multi-touch, resize/orientation, quality tiers.

## 15. Free deployment options (checked 2026-12-27)
Game is static (HTML/JS/assets, save in localStorage), so no server cost.
- Vercel Hobby (free, personal/non-commercial): already connected to Ilyan's account, GitHub auto-deploy, preview URLs, 100 GB Fast Data Transfer/month. Easiest start, e.g. snow-rally.vercel.app.
- Cloudflare Pages Free: static requests/bandwidth unlimited, 500 builds/month, 25 MiB max file size. Best if game gets popular; Ilyan's Cloudflare is also connected. Custom domain easy.
- GitHub Pages Free: public repo, 1 GB site, soft 100 GB/month bandwidth. Fine backup, fewer features.
Recommendation: build + preview on Vercel, public launch can move to Cloudflare Pages if traffic grows. Custom domain later (e.g. snowrally.ilyankhan.tech or own domain) on either, HTTPS included free.
