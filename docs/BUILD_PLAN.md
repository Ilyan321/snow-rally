# Snow Rally — Step-by-Step Build Plan

Rule from Ilyan: build with procedure, phase by phase, not all at once. V1 must be made perfectly, not excused as just v1.

## Working procedure (applies to every phase)
1. One phase at a time. Next phase does not start until current phase passes its Done criteria.
2. Each phase ends with: working preview Ilyan can open, short changelog, screenshot/video proof where visual, known issues list.
3. Ilyan checkpoint at end of each phase: approve, tweak, or redo that phase before moving on. Handling and look checkpoints are mandatory, not optional.
4. Commit per phase (GitHub when repo created), preview deploy per phase (Vercel), so every phase is playable and reversible.
5. No placeholder art in final v1. Early phases may use simple shapes internally to prove systems; they get replaced in art phases before v1 is called done.
6. Test every phase on desktop keyboard + mobile touch layout, and check performance before adding more.
7. Update docs/PLAN.md when a decision changes; never let plan and game drift apart.

---

## Phase 0 — Project setup
Goal: empty but deployable skeleton.
Steps:
1. Initialise Vite + TypeScript in workspace/snow-rally, install Three.js.
2. Folder structure: src/core, src/world, src/vehicle, src/ui, src/challenges, src/save, src/audio, public assets.
3. Basic page: canvas full screen, loading screen with title, FPS counter (dev only), quality tier detection.
4. Git init, first commit. Connect Vercel preview deploy. Confirm preview URL loads.
Done when: preview link opens a loading/title screen on desktop and phone, no console errors.
Ilyan checkpoint: confirm deploy route (Vercel first recommended) and repo name/visibility.

## Phase 1 — Driving prototype (handling first)
Goal: one car that feels right on flat snow before any world detail.
Steps:
1. Flat snow plane, simple test road loop, chase camera with lag and speed FOV.
2. Vehicle model: throttle/brake/reverse, speed-sensitive steering, drift angle vs travel direction, counter-steer, handbrake, weight-transfer body roll/pitch visuals.
3. Keyboard controls WASD/arrows/space; basic touch buttons.
4. Speedometer HUD bottom-right, minimap placeholder top-left (position locked per Ilyan).
5. Tuning constants in one config file (grip, steering curve, brake force, top speed).
Done when: driving in circles, drifting and catching slides feels fun for 2 minutes straight; 60 fps desktop.
Ilyan checkpoint: HANDLING APPROVAL. He drives it and says grip/drift/steering feel right or what to change. Do not build world on bad handling.

## Phase 2 — World greybox: terrain, roads, zones
Goal: full 1.2 km valley shape drivable, no detail yet.
Steps:
1. Procedural-noise heightmap terrain, mountain ring boundary, flattened village/lake/quarry areas.
2. Road network as graph data first (nodes/edges), then spline road ribbons: ring road, village streets, forest road, pass switchbacks, quarry tracks, south straight, bridge.
3. Zone blockouts: village plots, lake ice plane, forest area, pass elevation, quarry terraces, river.
4. Surface detection per location (packed snow/ice/deep snow/gravel/wood) feeding physics grip.
5. Collision: terrain height + simple colliders for blockout buildings/trees/rocks.
Done when: can drive full ring road, cross lake, climb pass, enter quarry, no falling through world, surfaces feel different.
Ilyan checkpoint: map shape approval against world-map concept; move roads/zones now if needed, cheap at this stage.

## Phase 3 — Starter car + vehicle polish
Goal: white Alpen G Offroad looks and drives like the concept.
Steps:
1. Build SUV model: boxy body, round headlights, flat roof, rear spare wheel, black arches, glass, wheels with tread, clearcoat white paint, no badge.
2. Wheels steer/spin, suspension bounce, body roll, brake dive, exhaust vapour particles, tyre spray, fading tyre tracks.
3. Headlights (spotlights + cone), brake lights, reverse light.
4. Per-car config system (power, grip, drift, off-road, braking, sound character) ready for other cars.
Done when: car reads as white G-style SUV from chase cam and garage angles; spray/tracks sell snow driving.
Ilyan checkpoint: car look approval vs concept pic.

## Phase 4 — Environment art pass 1 (realism stack)
Goal: valley looks like concept pics, not greybox.
Steps:
1. PBR texture sets generated: snow, packed road, ice cracks, rock, wood, roof, gravel. Normal + roughness + AO maps for each.
2. HDRI/procedural sky + PMREM environment light, sun with PCFSoft shadows following car, fog, ACES tone mapping, colour grade.
3. Instanced pines/rocks/lamps/fences/signs with LOD; chalet variants with warm windows and chimney smoke; church landmark.
4. Frozen lake planar reflection (Ultra/High), river flow shader, snow sparkle, fake subsurface snowbank glow.
5. Falling snow particles, wind sway, sun shafts through pines.
Done when: screenshot from village/lake/forest/pass each recognisably matches concept mood; performance still in target on High.
Ilyan checkpoint: LOOK APPROVAL. Compare screenshots side by side with concept pics; adjust palette/light before UI/challenges pile on.

## Phase 5 — HUD, minimap on top, full map + GPS
Goal: Google Maps/GTA navigation working.
Steps:
1. HUD final layout: minimap top-left (circular, roads/lake/forest/markers/player arrow), speedo bottom-right, prompts centre-bottom, zone name toast.
2. Click/tap minimap or M opens full map: pan/zoom, zone labels, compass, scale bar, challenge/POI markers, medal states.
3. Click any marker/POI/spot: pin drops, A* route over road graph drawn gold on full map + minimap, distance + ETA, gold flag in world, recalculation off-route, clear route.
4. Fast travel to home/discovered viewpoints from full map.
Done when: set route from home to every challenge marker, follow minimap route successfully, off-road pin behaves.
Ilyan checkpoint: map/GPS feel approval.

## Phase 6 — Name, home, garage door, saving
Goal: GTA-style home loop.
Steps:
1. Title screen: Continue / New Game / Settings. New Game name input (2–16 chars), name stored, shown on nameplate/garage/results.
2. Home chalet south village: porch, nameplate, driveway, attached 2-car garage, warm interior light.
3. Garage door proximity sensor (~9 m, facing), roller animation, light spill, manual E toggle, collision by door state, door sound.
4. House interior one room: fireplace, map table (opens map), trophy shelf, bed/desk save + sleep time change (day/dusk/night presets).
5. Save system: localStorage schema with version, autosave toast, manual save at home, Continue spawns at home, export/import backup, settings persistence.
Done when: enter name, drive home, door opens, park inside, reload page, Continue returns same name/car/position state.
Ilyan checkpoint: home/save approval; this is the emotional core, get it right.

## Phase 7 — Challenge framework + first two challenges
Goal: prove challenge loop end to end.
Steps:
1. Gold flag markers in world + map, prompt, briefing panel (route, medals, recommended car/tyres, rewards), countdown, HUD (timer, pacenotes, medal targets, split delta), results, retry/next/free-roam.
2. Village Checkpoint Rush (8 gates) as tutorial.
3. Forest Sprint rally stage with pacenotes generated from road curvature, checkpoint gates, splits.
4. XP/credits/level system v1, medal storage, best times, autosave after results.
Done when: full loop home -> flag -> briefing -> run -> medal -> rewards -> save -> reload keeps medal.
Ilyan checkpoint: challenge feel + difficulty approval.

## Phase 8 — Remaining challenges + levels 1–10
Goal: all 10 challenges and progression.
Steps:
1. Lake Speed Trap, Ice Drift (drift scoring/combo), Forest Drift Zone.
2. Quarry Climb, Hill Climb, Mountain Pass Descent, Quarry Air (jump measure), Valley Tour finale.
3. Level thresholds/unlocks table, locked markers visible with required level, level-up toast + unlock list.
4. Side progression: 6 viewpoints, 12 golden flags, barn-find cabin discovery (car restore in Phase 9).
5. Night versions and reverse versions unlock logic (content reuses routes, lighting presets).
Done when: every challenge completable, medals/rewards/levels flow without soft-locks; progression pacing sanity-checked.
Ilyan checkpoint: difficulty/rewards approval; medal targets still provisional until Phase 12 tuning.

## Phase 9 — All cars + garage buy/modify
Goal: 7-car roster and economy.
Steps:
1. Build remaining car models: Kestrel Hatch R (red), Vostok Sedan, Nomad Pickup, Alpine Coupe GT, Titan Raid Truck, '78 Forest Coupe barn find. Each with config stats and sound character.
2. Garage menu: My Cars (parked slots visible), Buy Cars (3D preview turntable, stats, price/level, test drive), Modify, Tyres, Paint.
3. Mods with visible/stat effects: engine stages, weight, brakes, suspension/lift, tyres (snow/ice/studded/all-terrain), paint/finish, wheels, lights/rack/snorkel/spoiler/stripes/tint.
4. Economy: credits earn/spend, sell-back, garage expansion 2->4->6 slots, repair free at home.
Done when: buy car, it appears in garage slot, modify it, drive it, reload, everything persists.
Ilyan checkpoint: car roster look/feel approval, prices feel fair.

## Phase 10 — Audio
Goal: game sounds alive, no audio files needed.
Steps:
1. WebAudio engine per car character, wind by speed, tyre noise per surface, spray, impacts, garage door, checkpoint/medal stingers, UI clicks.
2. Ambient: village quiet, forest wind, lake ice creaks, fireplace inside home. Optional music loop decision with Ilyan.
3. Volume/mute settings, audio starts after first interaction.
Done when: driving with sound on feels faster; no annoying loops; mute works.
Ilyan checkpoint: sound approval.

## Phase 11 — Mobile, performance, quality tiers
Goal: smooth everywhere, perfect v1 standard.
Steps:
1. Touch controls final: steer, pedals, handbrake, interact, map tap; multi-touch tested; HUD scales for small screens; orientation handling.
2. Quality tiers Ultra/High/Balanced: DPR caps, SSAO/planar reflection/motion blur gating, particle budgets, shadow sizes, auto-detect + manual override.
3. Performance pass: instancing audit, draw calls, texture sizes, loading time, pause on tab hide, resize handling.
4. Post stack final: SSAO, subtle bloom, motion blur, colour grade per time of day.
Done when: 60 fps desktop High/Ultra, stable 30+ on mid Android Balanced, load fast, no layout breakage.
Ilyan checkpoint: phone test approval on his Nokia G21 if possible.

## Phase 12 — Balance, polish, QA (perfect v1 gate)
Goal: nothing rough ships.
Steps:
1. Medal target tuning from real recorded runs per challenge/car; rewards/economy pacing check.
2. Full playthrough test: new game name -> home -> all challenges -> level 10 path sanity, save/load at every stage, GPS to every marker, garage door edge cases, stuck/reset recovery everywhere.
3. Visual polish: screenshot review vs concept pics, UI spacing/typography, no placeholder assets, no gradient/glow slop.
4. Bug list burn-down, settings completeness, export/import save test, accessibility basics (shake off, steering sensitivity, text size).
Done when: QA checklist all green, Ilyan full playthrough without a blocking bug or ugly placeholder.
Ilyan checkpoint: V1 APPROVAL. Only after this is v1 called done.

## Phase 13 — Deploy and launch
Goal: public free link, shareable.
Steps:
1. Production build, Vercel deploy (snow-rally.vercel.app or chosen name), custom domain if Ilyan wants (e.g. snowrally.ilyankhan.tech), HTTPS check.
2. Cloudflare Pages mirror/option if traffic grows (unlimited static bandwidth).
3. Launch assets: screenshots, short gameplay clip, README with controls, LinkedIn post draft in Ilyan's voice (real build story, no invented numbers).
4. Final check on deployed URL desktop + phone, save works on production origin.
Done when: public link plays full game, Ilyan can share it.
Ilyan checkpoint: launch approval and post wording approval before anything is posted publicly.

## After v1 (only when Ilyan asks)
Cloud save/accounts, leaderboard, ghost replays, daily challenge, map expansion, multiplayer ideas, new cars/seasons.
