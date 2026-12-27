# Changelog

## Realism loop 1 + Phases 7-10 (2026-12-27)
- Ilyan's 12 words documented as detailed prompts in docs/REALISM_LOOP.md and implemented: procedural noise textures/drifts, true Sobel normal maps, roughness maps with polished road bands, GTAO + contact AO discs, HDRI-style sky with fBm clouds + PMREM, soft shadows, planar Reflector lake under transparent ice, fresnel SSS injection on snow, wind snow/spray/exhaust/chimney smoke particles, volumetric forest shafts + headlight cones, speed-based afterimage motion blur, ACES + split-tone grade + bloom
- Smooth steering physics: digital input ramp, spring-damper steering rack with rate limit and self-centering, visual wheel lag for tyre flex
- Phases 7-8: 10 challenges (checkpoint/speed/drift/jump), briefing/countdown/HUD/pacenotes/results, medals/XP/credits/levels, golden flags, viewpoints
- Phase 9: 7-car roster in garage, buy/drive, engine/brakes/weight mods, tyre types with real grip effects, garage expansion, barn-find cabin
- Phase 10: synthesized WebAudio engine/wind/drift noise, gate/medal stingers, mute
- Three.js externalized to CDN importmap so deploys fit; deployed READY dpl_BMapXT8jsLWpD4CnSpqAdrZSNh28, live Phase 7-8 verified

## Phase 6 — Name, home, garage, save
- Title screen Continue/New Game with name input, export/import save backup
- Home chalet + attached garage at south village, nameplate with player name, proximity roller door with interior light, workbench/tyre stack/posters
- Garage panel E near home: paint choices, sleep day/dusk/night, manual save, map table; localStorage versioned save
- Live verified Phase 6

## Phase 5 — HUD, full map + GPS (2026-12-27)
- Click/tap minimap (top-left) or press M for full map: pan, scroll zoom, zone labels, compass, scale bar, challenge/home/viewpoint markers, place list; game pauses while map is open
- Click any marker or any spot: pin drops and A* GPS routes over the real road graph (src/ui/gps.ts), gold route on full map and minimap, distance + ETA chip, gold beacon column in the world, off-route recalculation, clear button, arrival toast
- Gold challenge flags placed in world at all 10 challenge locations; zone name toast when entering village/lake/forest/pass/quarry/south shore
- Fast travel to home and viewpoints from the place list
- Build passes; deployed https://snow-rally.vercel.app (dpl_HZ2qx6NHFCJMrPbrwccN7jJQYSFp READY, live HTML verified Phase 5)
- Next: Phase 6 name/home/garage/save, pending Ilyan map/GPS approval

## Phase 4 — Environment realism pass (2026-12-27)
- After Ilyan's screenshot feedback (mirrored oversized sign, flat white world, cone mountains, 36 fps): sign fixed smaller with two readable faces, cone mountains removed so terrain ring is the mountain, camera closer/lower, title card hides once driving, dynamic resolution drops pixel ratio if fps falls below 42
- Procedural canvas PBR texture sets (src/world/textures.ts): snow albedo+bump sparkle, packed-road with tyre-polished bands, cracked ice, wood planks, shingle roofs with snow dusting
- Procedural sky dome with sun disc/halo + PMREM environment reflections, warmer lower sun, tighter soft-shadow camera following car, ACES grade with subtle vignette, contact shadow under car
- Layered pines with snow caps, pitched-roof chalets with snow caps and chimneys, village lamps with warm point lights, snowbanks along roads, fences
- Car: bigger all-terrain wheels, fender haunches, slanted windshield, stronger paint/glass environment reflection
- Build passes; live at https://snow-rally.vercel.app verified Phase 4 HTML (deploy call timed out twice but deployment landed)
- Next: Phase 5 HUD/full map/GPS, pending Ilyan look approval

## Phase 3 — Starter car (2026-12-27)
- Alpen G Offroad detailed model (src/vehicle/model.ts): upright white clearcoat body, flat roof with rails and sunroof, glasshouse with pillars, door seams/handles, side trim and running boards, mirrors, fender indicators
- Front: slatted grille, round chrome-ring headlights with real spotlights, fog lamps, skid plate; rear: covered spare wheel with chrome ring, tail/brake/reverse lights that react to driving, twin exhausts with cold vapour puffs
- Black wheel-arch flares; all-terrain wheels with tread blocks and 5-spoke rims that steer and spin; per-wheel suspension travel over terrain plus body bob, roll and brake dive from Phase 2 terrain following
- No badge or brand name anywhere on the car
- Build passes; deployed https://snow-rally.vercel.app (dpl_EhhaTN3R8YXtcj5Tq1E9v8fokzaT READY, live HTML verified Phase 3; first deploy attempt timed out with no deployment created, retry succeeded)
- Next: Phase 4 environment realism pass, pending Ilyan car-look approval

## Phase 2 — World greybox (2026-12-27)
- Full 1.2 km valley: analytic procedural-noise heightfield shared by mesh, car, roads and props; square mountain boundary, village plateau, frozen lake basin at -4 m, terraced quarry bowl to -18 m, north massif summit about 86 m, east forest shoulder, gentle south meadow
- Road network as data (src/world/roads.ts): ring road, village streets, lake shore, forest road + cabin track, 6-hairpin mountain pass, quarry track, river bridge road; ribbons draped on terrain with gold posts on ring road
- Zones blocked out: village chalets + church spire, lake ice, 1,300 instanced pines weighted to pine forest, quarry rocks/terraces, river + wooden bridge, zone signs, vertex-coloured terrain (snow/rock/gravel/forest floor)
- Car follows terrain height with pitch/roll, slope gravity on hills, camera stays above ground; surfaces: packed snow, loose snow, deep snow, lake ice, quarry gravel, bridge wood
- Minimap shows full valley with lake, quarry, forest and all roads; spawn at south village facing the village
- Build passes; deployed https://snow-rally.vercel.app (dpl_HupedtFFi1ukGihr4T8QUmzMpUoi READY, live HTML verified Phase 2)
- Next: Phase 3 starter SUV model, pending Ilyan map-shape approval

## Phase 1 — Driving prototype (2026-12-27)
- Fix after Ilyan playtest: A/D steering was inverted (heading sign vs chase camera), front-wheel visual and minimap arrow corrected; added snow spray from rear wheels and tyre tracks for driving feedback. Redeployed dpl_Esmz1p431xZNMjkMYuLucg1NVxsL READY.
- Custom fixed-timestep (120 Hz) vehicle physics: speed-sensitive steering, lateral grip model, drift/counter-steer, handbrake rotation, brake/reverse, drag and rolling resistance
- Surface grip: packed snow road 1.0, deep snow 0.68 with extra drag, frozen lake ice 0.36; HUD badge shows surface and drift state
- Simple white boxy test SUV with steering/spinning wheels, body roll and pitch (proper model is Phase 3)
- Test road loop ribbon with gold edge posts, chase camera with speed FOV, tree/house/boundary collision
- Keyboard WASD/arrows, Space handbrake, R reset; mobile touch steer/gas/brake/handbrake buttons
- Live minimap top-left with road, lake and player arrow; live speedometer
- Physics sanity: about 80 km/h at 3 s, 122 at 5 s, top about 163 km/h on packed snow
- Production build passes; deployed to https://snow-rally.vercel.app (deployment dpl_GjetyadrnwuQmt9n5dgmuN3o52Fb READY, live HTML verified Phase 1)
- Next: Phase 2 world greybox, pending Ilyan handling approval (mandatory checkpoint)

## Phase 0 — Project setup (2026-12-27)
- Vite + TypeScript + Three.js project initialised in workspace/snow-rally
- Folder structure: src/core, world, vehicle, ui, challenges, save, audio; docs and concept assets preserved
- Title/loading screen with snow valley scene, minimap top-left, speedometer bottom-right, quality-tier detection, FPS badge
- Production build passes (tsc + vite build)
- Git initialised, first commit b138bdd
- Deployed free on Vercel Hobby: https://snow-rally.vercel.app (deployment dpl_DXp7Y8bxjjRt8poXkRAswp36k5Gy, state READY, verified live)
- Next: Phase 1 driving prototype, pending Ilyan checkpoint approval of Phase 0
