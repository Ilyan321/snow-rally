# Snow Rally — Full Plan

Date: 2026-12-27
Owner: Ilyan Khan
Status: Planning, not built yet

## 1. The game in one line
A stage-based snow rally time-trial game where low grip, ice, braking distance and co-driver notes matter more than top speed.

## 2. Core promise
- Realistic feel: sliding, counter-steering, early braking, surface changes
- Clean premium look: flat colours, minimal HUD, no gradients/glow/AI-slop cards
- Playable today as a Muse Space, smooth on mobile and desktop
- Shareable link, best times saved, no account needed for v1

## 3. Tech stack decision

### V1 here (recommended first)
- Muse Space (web app in Library, shareable)
- HTML + CSS + vanilla JavaScript
- Canvas 2D pseudo-3D road renderer (segment-based road, hills, curves, parallax)
- requestAnimationFrame game loop, fixed-timestep physics update
- WebAudio API for synthesized engine, wind and snow sounds (no audio files)
- localStorage / Space state for best times, splits, settings, unlocked stages
- No build step, no dependencies, fast load, easy to tune live with Ilyan

Why not full 3D first: a Three.js open track makes collision, tuning and mobile performance much harder, and a boxy low-poly car can look worse than a polished pseudo-3D stage. Handling fun comes first.

### V2 own-repo version (portfolio/GitHub, after v1 feels right)
- TypeScript + Vite
- Three.js for true 3D low-poly stages, fog, headlights, snow particles
- Custom arcade-sim physics first (same constants/track data as v1); Rapier only if we need rigid-body crashes
- Tailwind CSS for menus/HUD only, game canvas stays custom
- Vercel deploy (already connected)
- Supabase later only for leaderboard/ghost sharing; client-submitted times are not trusted, so leaderboard needs server validation or stays casual/friends-only
- GitHub repo under Ilyan321, README with screenshots and handling notes

### Shared between v1 and v2
- Track data format: segments with curve, hill, surface, objects, notes
- Physics constants: grip per surface, braking, steering curve, drift model
- Stage names, times, medal targets, co-driver note rules

## 4. Game modes
1. Time Trial (v1): pick a stage, beat your best, splits at checkpoints
2. Championship (v1 if time, else v1.1): all 3 stages back to back, total time counts
3. Daily Stage (later): seeded random stage, same for everyone that day
4. Ghost (later): race your best run as a translucent car

## 5. Stages
1. Forest Sprint — daytime, pine forest, packed snow, gentle introduction
   - Target length: about 2.4 km, expected time about 1:40–2:00
   - Teaches: sliding, braking before corners, snowbank slowdown
2. Frozen Lake — pale blue ice sections mixed with snow
   - Target length: about 1.8 km, expected time about 1:20–1:40
   - Teaches: almost no braking on ice, tiny steering inputs
3. Mountain Pass — night, headlights, tight hairpins, drops at edges
   - Target length: about 3.1 km, expected time about 2:20–2:50
   - Teaches: trusting co-driver notes, handbrake hairpins

Medals per stage: Bronze = finish, Silver = clean run target, Gold = fast target. Exact times set after playtesting, never guessed in UI copy.

## 6. Car physics (the realistic part)
- Top speed: about 182 km/h on packed snow, less uphill, slightly more downhill
- Acceleration: strong low-end, tapers near top speed; wheelspin if full throttle from standstill on ice
- Braking: long stopping distance on snow, very long on ice; braking while turning reduces grip
- Surfaces and grip feel:
  - Packed snow: normal rally slide
  - Ice: grip roughly one third of packed snow, steering and braking both weak
  - Deep snow (edges): heavy drag, car bogs down
  - Snowbank: strong slowdown, pushes car back, small time loss, no instant reset
  - Gravel shoulder (rare): more grip, harsh vibration/shake
- Steering: speed-sensitive (less angle at high speed), smooth return to centre
- Drift model: car angle vs travel direction tracked separately; counter-steering catches slides; too much throttle mid-drift spins the car
- Handbrake: locks rear, sharp rotation for hairpins, kills speed if held
- Weight feel: nose dives under braking, body rolls in corners, landing bounce after crests
- Crests/jumps: brief airborne moment on big hills, no steering while airborne
- Damage: v1 light only — hard hits slow you and shake camera; no health bar, no DNF. Optional hardcore damage later
- Reset: R key / button puts car back on road centre, +3 second penalty, brief ghost so you do not instantly crash again

## 7. Track system
- Road built from short segments; each segment has curve, hill height, surface type
- Roadside objects: pines, snowbanks, rocks, signs, marshal posts, start/finish gantry, checkpoint boards
- Corner severity 1–6 like real pacenotes: 6 = flat out, 1 = hairpin
- Co-driver notes generated from upcoming segments, shown as text + arrow icon, e.g. "Left 4, don't cut", "Right 2, ice", "Crest, then left 3"
- Notes appear early enough to brake; timing scales with speed
- Optional spoken notes later via speech synthesis, off by default

## 8. Camera and visuals
- Chase camera behind and above car, slight lag in corners, FOV/speed lines avoided
- Camera shake: small on gravel/hits, setting to reduce/off
- Palette: ivory snow #F4F1EA, charcoal pines #232A2E, muted red car #B33A3A, pale ice blue #BFD9DE, muted gold accents #C6A15B for UI highlights
- Flat colours, hard shadows, fog for depth; no gradients, no glow, no dotted grids
- Car drawn as clean vector-style shapes with tilt, wheel spray, snow roost behind tyres in drifts, tyre tracks fading behind
- Falling snow particles, denser in Mountain Pass; particle budget capped for phones
- Night stage: flat translucent headlight cone, reflective signs, darker sky, dashboard-style HUD stays minimal
- Typography: clean sans for HUD, tabular numbers for timer/speed so digits do not jitter

## 9. HUD and screens
- Menu: title, stage select, best times, settings, how to play
- Countdown: 3-2-1-GO with engine rev allowed, false start just holds car
- HUD: speed km/h, stage time, split delta (+/- vs best), co-driver note, small stage progress bar, surface indicator when on ice
- Pause: resume, restart, quit to menu, settings
- Finish: total time, splits, medal, best time, restart / next stage / menu
- Settings: steering sensitivity, sound on/off, camera shake, quality (particle count), touch controls layout

## 10. Controls
Desktop:
- W / Up: throttle
- S / Down: brake / reverse at standstill
- A,D / Left,Right: steer
- Space: handbrake
- R: reset to road (+3s)
- P / Esc: pause
- M: mute

Mobile:
- Left/right steer buttons bottom-left, gas/brake pedals bottom-right, handbrake button above brake
- Multi-touch required: steer + gas at the same time must work
- Buttons large, semi-transparent flat, no clutter over road centre
- Optional tilt steering later, off by default

Gamepad: later, analogue steering/throttle if easy.

## 11. Audio
- Engine: WebAudio oscillator + filter, pitch follows RPM/speed and throttle
- Wind: filtered noise, rises with speed
- Snow/ice: soft crunch noise on snow, quieter hiss on ice, spray noise in drifts
- Hits: dull thud; countdown beeps; finish jingle kept short and clean
- Mute button always visible; audio starts only after first tap/click (browser rule)

## 12. Save data
- Best time + splits per stage, medals, unlocked stages, settings
- Stored locally in v1; no account, no personal data
- Championship total best stored separately

## 13. Performance targets
- 60 fps on desktop, stable 30+ fps on a mid Android phone
- Canvas devicePixelRatio capped at 2
- Pause automatically when tab hidden; timer must not jump
- Resize/orientation change handled without restarting stage
- No external images/fonts in v1, so load is instant and nothing breaks offline-ish

## 14. Build phases
1. V0.1 Handling prototype: one straight-ish forest road, car, steering, drift, speed, timer
2. V0.2 Real stage: curves, hills, surfaces, snowbanks, checkpoints, co-driver notes, reset
3. V0.3 Polish: menu, HUD, audio, particles, spray, mobile controls, finish screen, best times
4. V1.0: 3 stages, medals, championship if stable, shareable Space
5. V1.1: ghost replay, daily stage, gamepad, spoken notes toggle
6. V2: TypeScript + Vite + Three.js repo version for GitHub/Vercel, Supabase leaderboard only if wanted

## 15. Testing checklist
- Keyboard: every key, pause, reset, restart, false start
- Mobile: multi-touch steer+gas, brake+steer, orientation change, small screen HUD
- Physics: ice braking distance, spin recovery, handbrake hairpin, snowbank hit, crest airborne
- Timing: splits add up, delta vs best correct, reset penalty applied once
- Save: best time persists after reload, settings persist, unlocks persist
- Performance: no stutter with snow particles on, tab-switch pause works

## 16. Open decisions for Ilyan
- Name: Snow Rally, or something ownable like "Whiteout Rally" / "Pacenote"
- Car colour: muted red default, or ivory/gold Codie Valley style
- Difficulty default: realistic slide, or slightly assisted for first-time players
- Co-driver: text only, or voice toggle in v1
- Damage: light slowdown only (recommended), or hardcore
- Build route: v1 Space here first (recommended), or straight to Three.js repo

## 17. Revision 2026-12-27: small open world (Ilyan's direction)
Ilyan wants levels inside a small open-world map like Forza Horizon: free-roam driving, drive to challenge markers, accept challenges. Realistic-looking map and UI. Concept image generated at `~/workspace/your_files/snow-rally-concept/`.

This changes the tech call: a pseudo-3D segment road cannot do free-roam open world. New recommendation:
- V1 open world: Three.js 3D in the Space / web build, low-poly but realistic lighting, fog, shadows, snow particles. TypeScript + Vite if built as own repo; plain JS + Three.js if built as a Space first.
- Map: one snow valley about 1.2 km x 1.2 km for v1: village hub, frozen lake, pine forest roads, mountain pass loop, airstrip straight for speed traps. Roads as a network, off-road snow slows you, mountains/fences bound the map naturally.
- Free roam is the hub. Challenges sit at gold markers; drive in, press E / tap to accept.

### Challenge types (levels)
1. Rally Stage: checkpoint route, pacenotes, medal times (Forest Sprint, Frozen Lake, Mountain Pass)
2. Drift Zone: score points drifting through a marked forest road section
3. Speed Trap: fastest through a camera on the lake straight / airstrip
4. Checkpoint Rush: hit gates across the village before time runs out
5. Hill Climb: steep mountain road, traction is the enemy
6. Delivery / Rescue (later): reach a stranded car/cabin, careful driving, damage matters

### Progression
- Driver level + XP from challenges, medals, clean driving, discoveries (viewpoints, barn find)
- Unlocks: new cars, new challenge tiers, night versions, studded tyres
- Credits earned to buy cars/upgrades: tyres (snow/ice/studded), engine, weight, brakes

### Cars (fictional names, no real brands)
1. Kestrel Hatch R — starter AWD hatch, balanced, forgiving. The red car in the concept pic
2. Vostok Sedan AWD — heavier, stable at speed, worse in hairpins
3. Nomad Pickup 4x4 — slow, climbs anything, best off-road/deep snow
4. Alpine Coupe GT — fast, RWD, drift machine, scary on ice
5. Titan Raid Truck — unlock late, huge grip and power, clumsy in village
6. Barn find (hidden): old rally coupe in a cabin, free if found, best pacenote-stage car
Each car: speed / grip / drift / off-road stats, colour choices, tyre choice matters per surface.

### UI (from concept pic)
- Circular minimap bottom-left with roads + gold challenge markers
- Speedometer bottom-right, gear + AWD indicator
- Challenge prompt centre-bottom when near a marker: name + Press E to start
- Gold flag marker in world with distance
- Full map screen (M / tap minimap): challenges, fast travel to village/garage only
- Garage screen: car list, stats, colour, tyres, upgrades
- Clean ivory/charcoal/muted-gold, flat, no glow, no cluttered cards

### Honest scope
Concept pic is target mood, not literal v1 graphics. V1 in browser: stylised-realistic low-poly 3D, good lighting/fog/snow, smooth physics. It will read as the same game, not photoreal AAA. Map starts small on purpose; expand valley later.

## 18. V1 quality bar + graphics checklist (Ilyan, 2026-12-27)
Ilyan's rule: v1 must be made perfectly, not excused as "just v1". Quality gates before calling v1 done: no placeholder grey boxes, finished UI, tuned handling, working challenges/save/audio, tested desktop + mobile controls, performance checked. Scope stays small (one valley) so density and polish can be high. Fewer things done properly beats many things done badly.

### First car change
First/starter car is now a white boxy luxury off-road SUV copied in shape from the Mercedes G-Class off-roader: upright square body, round headlights, flat roof, rear spare wheel, black arches, all-terrain tyres. In-game name fictional (working name: "Alpen G Offroad"), no Mercedes badge/logo/name in the shipped game so it can be shared publicly. Stats: strong torque, best deep-snow/off-road grip, heavy body roll, slower steering, top speed lower than rally hatch. Red Kestrel Hatch R becomes an early unlock. Concept pic with the white SUV saved in `~/workspace/your_files/snow-rally-concept/`.

### Graphics features to keep in mind (Ilyan's list, with Three.js implementation)
1. Procedural noise: terrain height, snow drift shapes, rock/forest placement, snow sparkle, texture variation. Seeded so map is same every load.
2. Normal maps: generated canvas textures for snow, packed road, ice cracks, rock, wood, tyre tread. Gives surface detail without heavy geometry.
3. Roughness maps: ice = low roughness (shiny), packed snow = medium, deep snow/wood = high. Same generated texture set as normal maps.
4. Ambient occlusion: baked/vertex AO under trees, buildings, car; optional SSAO post pass on High/Ultra only.
5. HDRI sky: environment lighting for car paint and ice reflections; procedural sky + PMREM environment, or a small HDR if file size stays sane. Sun position matches sky.
6. Soft shadows: PCFSoft shadow maps, tuned shadow camera following the car so shadows stay crisp near player.
7. Planar reflection: frozen lake / ice sections only (Three.js Reflector-style), quality-gated because it renders scene twice.
8. Subsurface scattering: faked for snow — backlit translucency shader tint so snowbanks glow slightly warm against sun; not true SSS, looks the part, cheap.
9. Particles: falling snow, tyre spray/roost, exhaust vapour in cold air, chimney smoke in village. Budget caps per quality tier.
10. Volumetric light: fog + sun light shafts through pines (transparent cone/plane sprites), headlight cones at night; true volumetrics too heavy for web v1.
11. Motion blur: optional post pass, speed-based, subtle, off on lower tiers and can be disabled in settings.
12. Colour grade: ACES tone mapping, warm highlights / cool shadows grade matching concept pic, slight vignette. UI stays flat ivory/charcoal/gold on top.

### Quality tiers (so "perfect" still runs)
- Ultra: all above, planar reflection + SSAO + motion blur on, high particle count, DPR up to 2
- High: reflections on, SSAO off, motion blur optional, medium particles
- Balanced (phones): baked AO only, no planar reflection (env-map ice instead), low particles, DPR capped 1.5
Auto-detect first launch, manual override in settings. Target 60 fps desktop, stable 30+ on mid Android.

## 19. Map layout in detail (2026-12-27)
Concept world-map image saved in `~/workspace/your_files/snow-rally-concept/`. Layout below matches that image.

### Size, scale, orientation
- Playable valley: 1,200 m x 1,200 m. North is up. Origin (0,0) = village square.
- Coordinates in metres: +X east, +Z south (Three.js ground plane), Y up.
- Boundary: mountain ridge ring on all four sides, steep enough that cars cannot climb out. No invisible walls in normal play; ridge + deep snow + rock do the job.
- Driving across the map: about 45–70 seconds on roads. Small on purpose, dense everywhere, no empty filler.

### Zones
1. Village (centre, around 0,0, radius ~190 m, elevation 0 m)
   - ~28 chalets, church with spire (landmark visible from most of map), market square, lamp posts, fences, parked cars, chimney smoke
   - Streets: one main street NW–SE, one cross street, a small loop around the square. Packed snow, most grip in the game, tight corners between buildings
   - Garage at south edge of village (~40, 210): spawn point, car swap, upgrades, fast-travel point
   - Challenge: Checkpoint Rush through village streets
2. Frozen Lake (west, centre ~-370, 60, about 430 x 520 m, elevation -4 m)
   - Flat ice, cracks, snow patches, pressure ridges as low obstacles, a small island with pines near north shore
   - Lowest grip in game; planar reflection surface; best place to learn sliding safely, nothing to hit in the middle
   - Challenges: Lake Speed Trap on south-shore straight, Ice Drift circle, Frozen Lake rally stage across the ice
3. Pine Forest (east/southeast, centre ~390, 170, radius ~230 m, elevation +6 to +25 m)
   - Dense instanced pines, narrow winding forest road, snowbanks, fallen logs, a clearing with a cabin
   - Challenges: Forest Sprint rally stage (first real stage), Forest Drift Zone
   - Hidden: barn-find cabin in a clearing off the forest road, no marker until close
4. Mountain Pass (north, y elevation +35 to +130 m)
   - Switchback road with 6 hairpins climbing from village north gate to a summit viewpoint, rock walls one side, drop + guard posts other side, frozen waterfall
   - Narrowest road, ice patches in shaded corners, strongest wind/snow particles
   - Challenges: Hill Climb to summit, Mountain Pass rally stage (descent, pacenotes), summit viewpoint collectible
5. Quarry (northwest, centre ~-390, -360, radius ~150 m, elevation -10 to +20 m in terraces)
   - Terraced gravel/snow bowl, ramps, rock piles, containers, a frozen pond at bottom
   - Off-road playground built for the white G-style SUV: steep climbs, deep snow, jumps
   - Challenges: Quarry Climb (reach top terrace), Quarry Air (jump distance)
6. River + Bridge (southeast, from ~300, 430 to corner)
   - River cuts the corner, one wooden bridge, road continues to a viewpoint dead-end with a cabin
   - Shortcut: frozen river section drivable in deep winter areas, risky ice
   - Collectible viewpoint at bridge, photo spot
7. South Shore Straight + Meadow (south, z ~430, elevation -2 m)
   - Longest straight (~520 m) along lake south shore, gentle crests, snow meadow with scattered pines and a frozen pond
   - Speed runs, top-speed testing, gentle intro driving

### Road network
- Ring Road: main loop village -> lake west shore -> south straight -> bridge junction -> forest edge -> pass east descent -> village. About 3.6 km. Wide (9 m), packed snow, signs at every junction.
- Village streets: 7 m wide, tight, lamp-lit.
- Forest road: 6 m wide, winding, snowbanks both sides.
- Pass road: 6.5 m wide switchbacks, hairpins signed with chevron boards.
- Quarry tracks: dirt/gravel + snow mix, steep grades up to ~28%.
- Shortcuts: across frozen lake (fast, slippery), frozen river (risky), forest clearing cut (deep snow, SUV only really), quarry terrace drop.
- Every junction signed; gold route line on minimap only when a challenge/marker is selected, no permanent GPS clutter.

### Surfaces by zone (grip feel)
- Village packed snow: highest grip
- Ring road packed snow: normal rally slide
- Forest road: packed snow + loose snow edges
- Lake ice: lowest grip, long braking
- Pass shaded corners: ice patches, warned by pacenote/sign
- Quarry gravel-snow: more bite, harsh vibration
- Deep snow off-road: heavy drag, SUV copes, coupe suffers
- Bridge wood: medium grip, slippery when frosty

### Challenge markers (v1 set, 10)
1. Village Checkpoint Rush — village square, Level 1, tutorial-friendly
2. Forest Sprint — forest road start, Level 1, first rally stage
3. Lake Speed Trap — south shore straight, Level 2
4. Ice Drift — lake centre, Level 2
5. Forest Drift Zone — forest road mid, Level 3
6. Quarry Climb — quarry bottom, Level 3, SUV showcase
7. Hill Climb — pass bottom gate, Level 4
8. Mountain Pass Descent — summit, Level 5, full pacenotes
9. Quarry Air — quarry ramp, Level 5
10. Valley Tour — village, Level 6, full ring-road lap, championship finale
Each marker: gold flag in world + minimap, name, type icon, best result, medal targets, press E / tap to accept. Locked challenges show required level, still visible so map feels alive.

### Collectibles and discovery
- 6 viewpoints (summit, bridge, lake island, quarry top, church hill, forest cabin): drive in, XP, photo-mode spot
- 12 golden flags hidden off-road: credits each, encourages exploring in the SUV
- 1 barn find: old rally coupe in forest cabin, unmarked
- Fast travel: garage + discovered viewpoints only, keeps driving meaningful

### Spawn and first 5 minutes
- Spawn: garage forecourt, white G-style SUV, village and church ahead, lake visible left, pass behind
- Tutorial prompts in world, not popups: drive to gold flag (Village Checkpoint Rush), then Forest Sprint marker appears, then free roam opens with map hint
- First unlock (red rally hatch) after Forest Sprint medal, shown in garage

### Map UI
- Minimap: circular, rotating or north-up setting, roads ivory, lake pale blue, forest dark, gold challenge flags, white player arrow, selected route gold line
- Full map (M / tap minimap): matches concept image style, charcoal panel, ivory terrain, zone labels, compass, scale bar, challenge list side panel, fast-travel points
- Zone name toast when entering a zone ("PINE FOREST"), small, top centre, fades

### Build/performance notes
- Terrain: heightmap mesh from procedural noise, flattened/carved along road splines and village/lake/quarry areas; vertex colours + generated normal/roughness maps per surface
- Roads: spline ribbons following terrain, packed-snow texture, edge snowbanks as geometry
- Trees/rocks/lamps/fences: instanced meshes, LOD by distance, density highest near roads
- Buildings: ~6 chalet variants reused with colour/roof variation, warm emissive windows, chimney smoke particles only near player
- Collision: simple shapes (boxes/cylinders) for buildings, trees near road, rocks, bridge; terrain height for ground; no heavy physics engine needed for v1
- Lighting: one sun + HDRI environment, soft shadows following player, fog, night version swaps sky/lamps/headlights

## 20. All cars + home, garage, name and GTA-style saving (2026-12-27)
Concept image: home chalet with attached garage, door opening, red hatch inside, white SUV arriving, nameplate by door. Saved in `~/workspace/your_files/snow-rally-concept/`.

### Is GTA-style saving possible? Yes.
- Save data stored in browser localStorage (and Space state where available): player name, level/XP, credits, owned cars, each car's colour/mods/tyres, current car, parked car positions in garage, challenge medals/best times, collectibles, settings, time of day.
- Autosave after every challenge, purchase, modification and collectible. Small "Saved" toast, GTA-style.
- Manual save at home: bed/desk inside house, or parking in home garage and switching engine off.
- On load: Continue spawns you at home driveway in your current car, exactly the GTA/Forza feel. New Game asks name first.
- Limits, honest: local save lives in that browser/device. Clearing browser data deletes it. Cloud save across devices needs an account later (Supabase), not v1. Export/import save file button in settings as backup.

### Start flow and name
1. Title screen: Continue (if save exists, shows name + level + car) / New Game / Settings
2. New Game: "What should we call you, driver?" name input, 2–16 characters, shown on home nameplate, garage screen, challenge results and map profile. Changeable later in settings.
3. Short intro: dawn, home driveway, white SUV, first gold flag at village. No long cutscene.

### Home
- Location: south edge of village (~40, 210), replaces plain garage spawn. Small chalet: porch, warm windows, chimney smoke, fenced yard, driveway, nameplate with player name, lake view.
- Attached garage: starts 2-car, expandable to 4 then 6 slots with credits/level. Workbench, tool wall, tyre stack, rally posters, warm interior light.
- Garage door: proximity sensor, starts rolling up when your car is within ~9 m and facing it, light inside turns on, closes after you park inside or drive away. Manual open/close with E / tap prompt too. Collision only when closed. Door sound + light spill on snow.
- Parked cars stay visible in their slots with their colours/mods. Walk-free design: you stay in car, prompts handle enter home / swap car / modify / buy.
- House interior (press E at front door, simple interior scene): living room with fireplace, map table (opens world map), trophy shelf (medals appear), desk/bed (save + sleep to change time day/dusk/night), window view of lake. Keep interior small and polished, one room done well.
- Home upgrades later: bigger garage, porch lights, snowmobile shed. Not v1 core.

### Garage: modify and buy
Garage menu (inside garage or prompt at door): My Cars / Buy Cars / Modify / Tyres / Paint.
- Buy Cars: showroom list with 3D preview turntable in garage, stats, price, required level, test drive button (2 min free roam, no challenge progress). Bought car delivered into a free garage slot; if full, prompt to expand garage first.
- Modify (per car, costs credits, stats update live): 
  - Engine stages 1–3: power/top speed up
  - Turbo/supercharger where applicable: acceleration, engine sound change
  - Weight reduction: acceleration + braking + cornering
  - Brakes: stopping distance, big on ice
  - Suspension: rally (soft, travel), sport (low, grip), lift kit (SUV/truck, off-road)
  - Tyres: snow (all-round), ice (lake), studded (ice + pass, noisy, worse on gravel), all-terrain (quarry/deep snow)
  - Paint: palette incl. ivory white, muted red, charcoal, forest, pale blue, mustard gold; matte/metallic finish
  - Wheels: 4 styles, colour
  - Extras: rally light bar, roof rack, snorkel (SUV/truck), spoiler (hatch/coupe), mud flaps, window tint, stripe livery
- Sell car back at 60% (not starter, not barn find). Repair is free at home garage; damage is cosmetic + slight pull until repaired, no repair bills punishing fun.

### Car roster in detail (fictional names, stats 1–10)
Stats order: Speed / Grip / Drift / Off-road / Braking. Prices in credits earned from challenges.

1. Alpen G Offroad — starter, free, Level 1
   - White boxy luxury off-road SUV, Mercedes G-Class shape copy, no badge. 4WD, 420 hp, top speed 178 km/h, 0–100 about 6.8 s on snow
   - Stats 6 / 7 / 4 / 10 / 6. King of deep snow, quarry and shortcuts. Heavy body roll, slow steering, drifts wide and lazy
   - Best for: exploring, Quarry Climb, golden flags. Weak: tight village, hairpins
   - Signature mods: lift kit, snorkel, roof rack, light bar
2. Kestrel Hatch R — unlock: Forest Sprint medal, then 18,000 credits, Level 2
   - Muted red AWD rally hatch from first concept pic. 330 hp, top speed 205 km/h, 0–100 about 5.4 s
   - Stats 8 / 8 / 8 / 5 / 8. Balanced rally weapon, best all-rounder for stages
   - Best for: Forest Sprint, Mountain Pass. Weak: deep snow, quarry climbs
   - Signature mods: big spoiler, rally lights, mud flaps, stripe livery
3. Vostok Sedan AWD — 26,000 credits, Level 3
   - Long AWD sedan, stable and calm. 380 hp, top speed 218 km/h, 0–100 about 5.6 s
   - Stats 9 / 7 / 5 / 4 / 7. Fastest on ring road and south straight, understeers in hairpins
   - Best for: Valley Tour, speed traps. Weak: forest tight sections
4. Nomad Pickup 4x4 — 22,000 credits, Level 3
   - Crew-cab pickup, bed with spare wheels. 300 hp diesel feel, top speed 172 km/h, 0–100 about 7.9 s
   - Stats 5 / 6 / 6 / 9 / 5. Tail-happy fun, climbs well, carries momentum off-road
   - Best for: quarry, river shortcut, delivery-style challenges later
5. Alpine Coupe GT — 45,000 credits, Level 5
   - Low RWD coupe. 460 hp, top speed 242 km/h, 0–100 about 4.6 s on packed snow, wheelspin everywhere
   - Stats 10 / 5 / 10 / 2 / 8. Drift king, terrifying on ice, needs studded tyres and respect
   - Best for: drift zones, south straight. Weak: lake ice, deep snow, beginners
6. Titan Raid Truck — 70,000 credits, Level 6
   - Dakar-style raid truck, huge tyres, long travel suspension. 550 hp, top speed 190 km/h
   - Stats 7 / 6 / 5 / 10 / 5. Smashes snowbanks, jumps quarry ramps, clumsy in village streets
   - Best for: Quarry Air, off-road flags. Weak: village, pass hairpins
7. Barn Find: '78 Forest Coupe — hidden, free, restore for 8,000 credits
   - Old boxy rally coupe in forest cabin, dusty, one headlight out until restored. 260 hp, top speed 196 km/h
   - Stats 7 / 7 / 9 / 6 / 6 after restore. Character car, best pacenote-stage feel, unique engine sound
   - Discovery: no marker; cabin light visible through trees at dusk/night

### Economy sanity
- Challenge medal pays roughly 800–3,000 credits, first-time bonus double, golden flag 500, viewpoint 300. Player should afford Kestrel after first few challenges, a mid car by level 3–4, coupe/truck as late goals. No real-money anything.
- Mods cost 400–6,000 by tier. Garage expansion 10,000 (4 slots) / 25,000 (6 slots).

### Save data shape (for build)
profile { name, level, xp, credits }, cars[] { id, owned, colour, finish, wheels, tyres, mods{}, slot }, currentCarId, challenges { id: { medal, bestTime, bestScore } }, collectibles { viewpoints[], flags[], barnFind }, home { garageSlots, timeOfDay }, settings { quality, sound, shake, steering, minimapMode }, version field for future migrations.

## 21. Challenges and levels in detail (2026-12-27)
Concept image: Forest Sprint challenge HUD with checkpoint gate, pacenote, timer, medal targets, minimap route. Saved in `~/workspace/your_files/snow-rally-concept/`.
Note: all medal targets below are design targets. Final numbers get tuned from real playtest runs in the built game, never shipped guessed.

### Player levels 1–10
XP sources: challenge medal (bronze 100 / silver 200 / gold 350, first time x2), viewpoint 60, golden flag 40, barn find 500, clean free-roam driving small trickle (drift, air, near-miss of signs/posts, capped per session so grinding is pointless), daily first drive bonus.
Level thresholds (total XP): L1 0, L2 300, L3 800, L4 1,500, L5 2,500, L6 3,800, L7 5,400, L8 7,400, L9 9,800, L10 12,800.
Unlocks by level:
- L1: Alpen G Offroad, home + 2-car garage, Village Checkpoint Rush, Forest Sprint, snow tyres, paint
- L2: Kestrel Hatch R buyable (after Forest Sprint medal), Lake Speed Trap, Ice Drift, engine stage 1, ice tyres
- L3: Vostok Sedan + Nomad Pickup buyable, Forest Drift, Quarry Climb, studded tyres, garage expansion to 4
- L4: Hill Climb, engine stage 2, suspension options, photo mode
- L5: Alpine Coupe GT buyable, Mountain Pass Descent, Quarry Air, engine stage 3, night versions of stages
- L6: Titan Raid Truck buyable, Valley Tour finale, garage expansion to 6, reverse versions of rally stages
- L7: gold livery/paint finishes, challenge "Pro" medal targets (platinum) on all challenges
- L8: summit night viewpoint event, all-weather tyre, home porch upgrade
- L9: Valley Tour Pro, barn-find restoration discount
- L10: "Valley Legend" title on profile/results, gold nameplate at home, free paint/mods discount 25%
Level-up moment: toast + sound + unlock list, saved immediately. No level gating on free roam, exploring whole map allowed from minute one.

### Challenge flow (same for all)
Drive to gold flag -> prompt with name/type/best -> press E -> briefing panel (route on mini map, medal targets, recommended car/tyres, rewards, Start / Change Car / Cancel) -> car placed at start, countdown 3-2-1-GO -> HUD (timer/score, pacenotes where relevant, medal targets, split delta, minimap route) -> finish -> results (medal, time/score, best, XP + credits earned, level progress) -> Retry / Next Challenge (route set) / Free Roam. Instant restart with R hold, quit anytime with no penalty. Reset-to-road +3 s in timed events. No DNF except abandoning.

### The 10 challenges
1. Village Checkpoint Rush — Level 1, checkpoint race, village streets
   - 8 gates through village, about 900 m. Teaches steering/braking in the SUV. Targets: Bronze 1:20, Silver 1:05, Gold 0:52
   - Rewards: 100/200/350 XP, 800/1,400/2,200 credits. Recommended: Alpen G, snow tyres
2. Forest Sprint — Level 1, rally stage, pine forest road
   - Point-to-point about 1.6 km, pacenotes, snowbanks. First real stage; medal unlocks Kestrel purchase. Targets: Bronze 2:10, Silver 1:50, Gold 1:35
   - Rewards: as above, first-medal bonus unlock message. Recommended: Alpen G first, Kestrel for gold
3. Lake Speed Trap — Level 2, speed trap, south-shore straight
   - Fastest speed through camera gate, run-up from village road. Targets: Bronze 150 km/h, Silver 175, Gold 195
   - Rewards: 100/200/350 XP, 700/1,200/2,000 credits. Recommended: Kestrel/Vostok, snow tyres; ice shortcut run-up is risky bonus
4. Ice Drift — Level 2, drift score, frozen lake centre
   - 60 seconds, drift score in marked ice circle, combo multiplier for linked drifts, spin resets combo not score. Targets: Bronze 8,000, Silver 15,000, Gold 24,000
   - Recommended: Kestrel, ice tyres. SUV can medal bronze, coupe later destroys it
5. Forest Drift Zone — Level 3, drift score, forest road section
   - Drift through marked 700 m section, score only inside zone, hitting trees halves combo. Targets: Bronze 10,000, Silver 18,000, Gold 28,000
   - Recommended: Kestrel or Nomad, snow tyres
6. Quarry Climb — Level 3, hill climb / off-road, quarry terraces
   - Bottom pond to top terrace, about 650 m, steep grades, deep snow, one jump. Targets: Bronze 1:40, Silver 1:20, Gold 1:02
   - Recommended: Alpen G or Nomad, all-terrain tyres. Coupe need not apply
7. Hill Climb — Level 4, hill climb, mountain pass ascent
   - Village north gate to summit, about 1.9 km, 6 hairpins, ice patches. Targets: Bronze 2:40, Silver 2:15, Gold 1:55
   - Recommended: Kestrel, studded tyres
8. Mountain Pass Descent — Level 5, rally stage, summit to village
   - About 1.9 km downhill, full pacenotes, braking zones, night version unlocks same level. Targets: Bronze 2:30, Silver 2:05, Gold 1:48
   - Recommended: Kestrel or barn find, studded tyres, good brakes mod
9. Quarry Air — Level 5, jump distance, quarry ramp
   - Best of 3 jumps, distance + clean landing bonus, crash landing counts half. Targets: Bronze 28 m, Silver 38 m, Gold 48 m
   - Recommended: Titan later, Nomad/Alpen G early, all-terrain
10. Valley Tour — Level 6, championship lap, full ring road
    - About 3.6 km lap, all surfaces, checkpoints, pacenotes on pass/forest sections. Targets: Bronze 4:30, Silver 3:55, Gold 3:30
    - Rewards double: 200/400/700 XP, 1,800/3,000/5,000 credits. Finale; gold unlocks Pro targets everywhere at L7

### After gold: replay value
- Night versions (L5): same routes, headlights, +50% rewards, separate best times
- Reverse versions (L6): rally stages reversed, separate medals
- Pro/platinum targets (L7): tighter targets, cosmetic rewards, title progress
- Personal bests + split deltas always shown; ghost of best run on rally stages (later if performance allows)

### Side activities (not challenges, still progression)
- 6 viewpoints: drive in, XP, fast-travel unlock, photo spot
- 12 golden flags: hidden off-road, credits + XP, map shows count per zone not exact spots
- Barn find: forest cabin, restore, unique car
- Free-roam skill XP: drift/air/clean corner, small and capped

### Pacing check
First session: name -> home -> Checkpoint Rush -> Forest Sprint -> level 2 -> buy tyres/engine or save for Kestrel -> lake challenges. Kestrel affordable after roughly 6–8 medal results. Coupe/truck are late goals after Valley Tour. Total gold-everything completion is a multi-session goal, not a one-evening grind.

## 22. Minimap on top + Google Maps/GTA GPS + game folder (2026-12-27)
Ilyan's changes:
- Minimap moves to the TOP of the HUD (top-left), not bottom-left as in concept pics. Speedometer stays bottom-right. Timer/pacenote stay top-centre during challenges, medal panel top-right; minimap top-left balances it.
- Click/tap the minimap (or M) opens the full map.
- Full map works like Google Maps/GTA: pan/zoom, click any challenge marker, POI or free spot to drop a pin, GPS route line drawn following roads to that destination, distance + ETA shown, route also on minimap and gold flag in world. Clear route button. Off-road pins route to nearest road then dashed line.
- Implementation: road network as graph (junction/POI nodes, spline edges), A* pathfinding, route re-computed if player goes far off route. Turn arrow on minimap near junctions.
- Game folder created: `~/workspace/snow-rally/` with README.md, docs/PLAN.md, docs/TECH_STACK.md, assets/concept/ (all 5 concept images), src/ and public/ ready for build.
- Entire tech stack documented in `~/workspace/snow-rally/docs/TECH_STACK.md`: TypeScript + Vite, Three.js WebGL2, procedural-noise terrain, spline roads, instancing/LOD, PBR normal/roughness/AO maps, HDRI PMREM sky, PCFSoft shadows, planar lake reflection, fake SSS snow, GPU particles, volumetric-light fakes, post-processing (ACES, colour grade, SSAO, subtle bloom, motion blur), custom vehicle physics, A* GPS, HTML/CSS UI, WebAudio, localStorage save, quality tiers, Vercel/GitHub.
