# Realism loop — Ilyan's 12 words

Target: demo concept pic / Forza Horizon feel in a browser. Loop: prompt -> implement -> build -> deploy -> browser test -> screenshot compare -> tune -> repeat. Honest ceiling: stylised-realistic WebGL, not AAA photoreal. Every loop must move the screenshot closer: material detail, light, depth, reflections, atmosphere, camera.

## 1. Procedural noise
Prompt: "Break every flat colour with seeded procedural noise at three scales (macro patches, metre grain, centimetre sparkle) in world space. Domain-warp terrain drifts so ridges curve with wind direction. Snow albedo, road polish, rock exposure, forest density and snowdrift placement all come from the same seeded fBm so the valley is identical every load and nothing tiles visibly. Sparkle glints only where sun hits, never in shade."
Implementation: terrain fBm heightfield, canvas noise textures, vertex-colour zone blending, instanced snowdrifts, sparkle points near car.

## 2. Normal maps
Prompt: "Generate true tangent-space normal maps from height fields (Sobel) for snow wind ridges, packed road ruts, ice cracks, rock strata, wood grain and roof shingles. Normals must catch low sun at grazing angles so flat geometry reads carved. Two scales blended: broad undulation plus fine grain."
Implementation: height->normal canvas generation, normalMap + normalScale per material.

## 3. Roughness maps
Prompt: "Per-pixel roughness: powder snow 0.92, packed road polished bands 0.55, lake ice 0.14 with rough snow patches 0.8, wet rock 0.45, dry wood 0.9, chrome 0.12, car clearcoat 0.18. Roughness variation must follow the same noise as albedo so shiny patches look melted, not random."
Implementation: roughnessMap canvases aligned with albedo features.

## 4. Ambient occlusion
Prompt: "Ground every object: GTAO screen-space pass on High/Ultra, baked contact discs under trees, houses, rocks and car on all tiers, darker creases where walls meet snow and under roof eaves. AO must be soft and warm-grey, never black blobs."
Implementation: GTAOPass quality-gated, instanced contact discs, contact shadow under car.

## 5. HDRI sky
Prompt: "Procedural HDRI-style sky: blue-grey zenith, warm horizon, sun disc with halo, fBm cloud layer lit from sun side, PMREM environment generated from the same sky so paint, glass and ice reflect the actual sky. Day/dusk/night presets re-tint sky, fog and sun together."
Implementation: sky dome shader + PMREM, time presets.

## 6. Soft shadows
Prompt: "PCFSoft shadow map following the car in a tight frustum for crisp contact shadows, radius-softened edges, normal bias to kill acne on snow, long warm shadows from low sun. Shadow darkness lifted by hemisphere bounce so shade reads blue, not black."
Implementation: directional shadow 105 m frustum, radius, bias tuning.

## 7. Planar reflection
Prompt: "True planar reflection on the frozen lake from a mirrored camera (Reflector), half resolution, blended under cracked-ice overlay with fresnel so grazing angles mirror mountains and sky while looking down shows cracks and snow patches. Quality-gated off on Balanced."
Implementation: Reflector ellipse under transparent ice material.

## 8. Subsurface scattering
Prompt: "Fake SSS for snow and ice: wrap lighting plus backlit transmission term pow(saturate(V·-(L+N·distortion))) tinted blue-white for ice and warm for snowbanks near lamps, so sun glows through drift edges and the lake rim. Thin areas glow, thick areas stay matte."
Implementation: onBeforeCompile injection on snow/ice materials.

## 9. Particles
Prompt: "Layered particles with wind: falling snow with gust sway, tyre spray roost scaled by slip and surface, cold exhaust vapour, chimney smoke columns, headlight snow dust. Soft round sprites, depth-faded, budgets per quality tier, spray colour tinted by surface."
Implementation: Points pools, wind field, smoke emitters at chimneys.

## 10. Volumetric light
Prompt: "Volumetric feel without raymarching: exponential height fog, sun-shaft cones through pine forest aligned to sun direction with additive soft falloff, headlight cones in falling snow, lamp halos. Shafts fade with distance and time of day, never solid geometry look."
Implementation: fog + transparent cone meshes + bloom.

## 11. Motion blur
Prompt: "Subtle speed-based motion blur: afterimage/velocity smear only above 70 km/h, stronger at screen edges, zero at standstill so HUD and car stay readable. Disable on Balanced and when fps drops."
Implementation: AfterimagePass damp mapped from speed, quality-gated.

## 12. Colour grade
Prompt: "Filmic grade: ACES tone mapping, warm highlights and cool shadows split-tone, slight saturation lift on gold/red accents, gentle vignette, bloom threshold 0.85 so only sun, lamps and headlights bleed. Snow must stay ivory, never blue-grey or blown white."
Implementation: EffectComposer Render -> GTAO -> Bloom -> Afterimage -> Grade ShaderPass -> Output.

## Loop log
- Loop 0 (Phase 4): textures, sky, layered pines, lamps, snowbanks. Screenshot still flat: no post chain, no true normals/roughness, no reflection, cone-free but empty midground.
- Loop 1: full 12-word implementation below, browser test, compare.
