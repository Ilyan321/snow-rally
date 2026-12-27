import * as THREE from 'three';
// @ts-ignore addons via CDN importmap
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
// @ts-ignore
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
// @ts-ignore
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
// @ts-ignore
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
// @ts-ignore
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';
// @ts-ignore
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
// @ts-ignore
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
// @ts-ignore
import { Reflector } from 'three/addons/objects/Reflector.js';
import './style.css';
import { detectQuality } from './core/quality';
import { Input } from './core/input';
import { VehicleState } from './vehicle/physics';
import { createAlpenG } from './vehicle/model';
import { terrainHeight, terrainGradient, LAKE, QUARRY } from './world/terrain';
import { ROADS, SPAWN } from './world/roads';
import { snowTextures, roadTextures, iceTexture, woodTexture, roofTexture, snowNormal, roadNormal, roughnessCanvas } from './world/textures';
import { POIS, type Poi } from './world/pois';
import { Gps, type Route } from './ui/gps';
import { defaultSave, loadSave, storeSave, exportSave, importSave, type SaveData } from './save/save';
import { CHALLENGES, GOLDEN_FLAGS, levelForXp, type Challenge } from './challenges/challenges';
import { CARS } from './vehicle/cars';
import { GameAudio } from './audio/audio';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
const loader = document.querySelector<HTMLDivElement>('#loader');
const qualityBadge = document.querySelector<HTMLSpanElement>('#quality-badge');
const fpsBadge = document.querySelector<HTMLSpanElement>('#fps-badge');
const driftBadge = document.querySelector<HTMLSpanElement>('#drift-badge');
const speedValue = document.querySelector<HTMLElement>('#speed-value');
const minimapCanvas = document.querySelector<HTMLCanvasElement>('#minimap-canvas');
if (!canvas) throw new Error('Missing game canvas');

const quality = detectQuality();
if (qualityBadge) qualityBadge.textContent = `${quality.tier.toUpperCase()} quality`;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.pixelRatioCap));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = quality.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd7e0e2, 0.00032);
// Procedural sky dome + PMREM environment light (HDRI-style reflections).
{
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x5f7f96) },
      horizonColor: { value: new THREE.Color(0xe8e2d4) },
      sunDirection: { value: new THREE.Vector3(-0.55, 0.38, -0.35).normalize() },
      sunColor: { value: new THREE.Color(0xffdfae) },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vDir; uniform vec3 topColor; uniform vec3 horizonColor; uniform vec3 sunDirection; uniform vec3 sunColor;
      void main(){ float h = clamp(vDir.y, 0.0, 1.0); vec3 col = mix(horizonColor, topColor, pow(h, 0.62));
      float sunAmount = pow(max(dot(normalize(vDir), sunDirection), 0.0), 220.0);
      float halo = pow(max(dot(normalize(vDir), sunDirection), 0.0), 7.0);
      col += sunColor * (sunAmount * 1.5 + halo * 0.16);
      vec2 cuv = vDir.xz / max(vDir.y + 0.18, 0.12);
      float cloud = sin(cuv.x * 1.7 + sin(cuv.y * 2.3)) * sin(cuv.y * 1.3 + sin(cuv.x * 1.9));
      cloud = smoothstep(0.25, 0.95, cloud) * smoothstep(0.02, 0.24, vDir.y) * 0.34;
      col = mix(col, vec3(0.96, 0.95, 0.93), cloud);
      gl_FragColor = vec4(col, 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1600, 32, 18), skyMaterial);
  (window as unknown as { __skyUniforms?: unknown }).__skyUniforms = skyMaterial.uniforms;
  scene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 18), skyMaterial.clone()));
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  scene.environmentIntensity = 0.85;
}
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 2200);

const hemisphere = new THREE.HemisphereLight(0xdfeaf0, 0x9aa39c, 1.15);
scene.add(hemisphere);
const sun = new THREE.DirectionalLight(0xffdfae, 3.1);
sun.position.set(-90, 130, -60);
sun.castShadow = quality.shadows;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -72;
sun.shadow.camera.right = 72;
sun.shadow.camera.top = 72;
sun.shadow.camera.bottom = -72;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.05;
scene.add(sun);
scene.add(sun.target);

const colliders: Array<{ x: number; z: number; r: number }> = [];
let seed = 42;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

const terrainGeometry = new THREE.PlaneGeometry(1240, 1240, 190, 190);
terrainGeometry.rotateX(-Math.PI / 2);
{
  const pos = terrainGeometry.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const snow = new THREE.Color(0xf4f1ea);
  const rock = new THREE.Color(0x5d6670);
  const gravel = new THREE.Color(0x9a9184);
  const forestFloor = new THREE.Color(0xdfe3da);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);
    const grad = terrainGradient(x, z);
    const slope = Math.hypot(grad.gx, grad.gz);
    tmp.copy(snow);
    if (Math.hypot(x - QUARRY.x, z - QUARRY.z) < QUARRY.r) tmp.lerp(gravel, 0.75);
    if (Math.hypot(x - 390, z - 170) < 235) tmp.lerp(forestFloor, 0.55);
    tmp.lerp(rock, Math.min(1, Math.max(0, (slope - 0.55) * 1.5)));
    tmp.lerp(rock, Math.min(0.65, Math.max(0, (h - 85) / 130)));
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  terrainGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeometry.computeVertexNormals();
}
const snowTex = snowTextures();
const terrainMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true, map: snowTex.map, normalMap: snowNormal(), normalScale: new THREE.Vector2(0.85, 0.85), roughnessMap: roughnessCanvas(0.92, 0.16, 110), roughness: 1,
});
terrainMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
    .replace(
    '#include <emissivemap_fragment>',
    `#include <emissivemap_fragment>
     vec3 sssView = normalize(vViewPosition);
     float sssFresnel = pow(1.0 - abs(dot(normalize(normal), sssView)), 3.0);
     totalEmissiveRadiance += vec3(0.30, 0.42, 0.52) * sssFresnel * 0.13;
     // Snow sparkle: world-cell glints, faded with distance (research loop C).
     float sparkDist = length(vViewPosition);
     vec2 cell = floor(vWorldPos.xz * 14.0);
     float hash = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
     float glint = step(0.985, hash) * pow(sssFresnel + 0.25, 2.0);
     totalEmissiveRadiance += vec3(1.0, 0.98, 0.94) * glint * 0.55 * smoothstep(65.0, 18.0, sparkDist);`,
  );
};
const ground = new THREE.Mesh(terrainGeometry, terrainMaterial);
ground.receiveShadow = true;
scene.add(ground);

const lake = new THREE.Mesh(
  new THREE.CircleGeometry(1, 72),
  new THREE.MeshPhysicalMaterial({ map: iceTexture(), color: 0xd7e8ec, roughness: 0.14, metalness: 0.04, clearcoat: 0.9, envMapIntensity: 1.5 }),
);
lake.rotation.x = -Math.PI / 2;
lake.position.set(LAKE.x, -3.82, LAKE.z);
lake.scale.set(LAKE.rx, LAKE.rz, 1);
lake.receiveShadow = true;
(lake.material as THREE.MeshPhysicalMaterial).transparent = true;
(lake.material as THREE.MeshPhysicalMaterial).opacity = 0.74;
scene.add(lake);
if (quality.tier === 'ultra') {
  const mirror = new Reflector(new THREE.CircleGeometry(1, 64), {
    clipBias: 0.003,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0x9fb6bd,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(LAKE.x, -3.94, LAKE.z);
  mirror.scale.set(LAKE.rx * 0.98, LAKE.rz * 0.98, 1);
  scene.add(mirror);
}

// Road network ribbons draped on terrain.
const roadSamples: THREE.Vector3[] = [];
const roadPolylines: THREE.Vector3[][] = [];
for (const roadDef of ROADS) {
  const curve = new THREE.CatmullRomCurve3(
    roadDef.points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    roadDef.closed,
    'catmullrom',
    0.35,
  );
  const length = curve.getLength();
  const count = Math.max(24, Math.floor(length / 6));
  const samples = curve.getSpacedPoints(count);
  roadPolylines.push(samples);
  roadSamples.push(...samples);
  const half = roadDef.width / 2;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const limit = roadDef.closed ? samples.length : samples.length - 1;
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    const next = samples[(i + 1) % samples.length];
    const prev = samples[(i - 1 + samples.length) % samples.length];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const y = terrainHeight(p.x, p.z) + 0.16;
    positions.push(p.x + nx * half, y, p.z + nz * half, p.x - nx * half, y, p.z - nz * half);
    uvs.push(0, i * 0.55, 1, i * 0.55);
    if (i < limit) {
      const a = i * 2;
      const b = ((i + 1) % samples.length) * 2;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const roadTex = roadTextures();
  const road = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    map: roadTex.map, normalMap: roadNormal(), normalScale: new THREE.Vector2(0.9, 0.9), roughnessMap: roughnessCanvas(0.78, 0.3, 1, true), roughness: 1,
  }));
  road.receiveShadow = true;
  scene.add(road);
}
// Gold posts along the ring road.
{
  const ring = roadPolylines[0];
  const postGeometry = new THREE.CylinderGeometry(0.12, 0.12, 1.15, 6);
  const postMaterial = new THREE.MeshStandardMaterial({ color: 0xc6a15b, roughness: 0.6 });
  const posts = new THREE.InstancedMesh(postGeometry, postMaterial, 90);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 90; i++) {
    const p = ring[Math.floor((i / 90) * ring.length)];
    const side = i % 2 === 0 ? 1 : -1;
    dummy.position.set(p.x + side * 4.1, terrainHeight(p.x, p.z) + 0.58, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
  }
  scene.add(posts);
}


const treeCount = quality.tier === 'balanced' ? 650 : 1300;
const trunks = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.35, 0.5, 3.2, 6),
  new THREE.MeshStandardMaterial({ color: 0x4a382b, roughness: 1 }),
  treeCount,
);
const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e3a2e, roughness: 0.96, flatShading: true });
const pineSnowMat = new THREE.MeshStandardMaterial({ color: 0xe9efec, roughness: 0.95, flatShading: true });
const tops = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 5.2, 9), pineMat, treeCount);
const mids = new THREE.InstancedMesh(new THREE.ConeGeometry(2.0, 4.4, 9), pineMat, treeCount);
const tips = new THREE.InstancedMesh(new THREE.ConeGeometry(1.35, 3.6, 9), pineMat, treeCount);
const caps = new THREE.InstancedMesh(new THREE.ConeGeometry(0.85, 1.7, 9), pineSnowMat, treeCount);
{
  const dummy = new THREE.Object3D();
  let placed = 0;
  let guard = 0;
  while (placed < treeCount && guard++ < treeCount * 30) {
    let x: number;
    let z: number;
    if (random() < 0.62) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 235;
      x = 390 + Math.cos(angle) * radius;
      z = 170 + Math.sin(angle) * radius;
    } else {
      const angle = random() * Math.PI * 2;
      const radius = 230 + random() * 330;
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
    }
    if (Math.hypot(x, z) < 205) continue;
    if (Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) < 1.08) continue;
    if (Math.hypot(x - QUARRY.x, z - QUARRY.z) < QUARRY.r * 0.95) continue;
    if (roadSamples.some((p) => Math.hypot(p.x - x, p.z - z) < 10)) continue;
    const scale = 0.85 + random() * 1.15;
    const baseY = terrainHeight(x, z);
    dummy.position.set(x, baseY + 1.6 * scale, z);
    dummy.scale.setScalar(scale);
    dummy.rotation.y = random() * Math.PI;
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);
    dummy.position.y = baseY + 4.6 * scale;
    dummy.updateMatrix();
    tops.setMatrixAt(placed, dummy.matrix);
    dummy.position.y = baseY + 6.9 * scale;
    dummy.updateMatrix();
    mids.setMatrixAt(placed, dummy.matrix);
    dummy.position.y = baseY + 9.0 * scale;
    dummy.updateMatrix();
    tips.setMatrixAt(placed, dummy.matrix);
    dummy.position.y = baseY + 9.9 * scale;
    dummy.updateMatrix();
    caps.setMatrixAt(placed, dummy.matrix);
    const tint = 0.75 + random() * 0.55;
    const pineTint = new THREE.Color(tint * 0.9, tint, tint * 0.92);
    tops.setColorAt(placed, pineTint); mids.setColorAt(placed, pineTint); tips.setColorAt(placed, pineTint);
    colliders.push({ x, z, r: 0.85 });
    placed++;
  }
  trunks.count = placed;
  tops.count = placed;
  mids.count = placed;
  tips.count = placed;
  caps.count = placed;
}
trunks.castShadow = quality.shadows;
tops.castShadow = quality.shadows;
mids.castShadow = quality.shadows;
tips.castShadow = quality.shadows;
scene.add(trunks, tops, mids, tips, caps);

const wallMaterial = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.92 });
const roofMaterial = new THREE.MeshStandardMaterial({ map: roofTexture(), roughness: 0.95 });
const snowRoofMaterial = new THREE.MeshStandardMaterial({ color: 0xf5f2ea, roughness: 0.94 });
function pitchedRoof(width: number, height: number, depth: number) {
  const hw = width / 2; const hd = depth / 2;
  const verts = new Float32Array([
    -hw,0,-hd, hw,0,-hd, 0,height,-hd,
    hw,0,hd, -hw,0,hd, 0,height,hd,
    -hw,0,hd, -hw,0,-hd, 0,height,-hd, 0,height,hd,
    hw,0,-hd, hw,0,hd, 0,height,hd, 0,height,-hd,
  ]);
  const idx = [0,1,2, 3,4,5, 6,7,8, 6,8,9, 10,11,12, 10,12,13];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(verts.length / 3 * 2).map((_, i) => (i % 4) * 0.5), 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
const windowMaterial = new THREE.MeshStandardMaterial({ color: 0xffc978, emissive: 0xff9d3c, emissiveIntensity: 1.8 });
for (let i = 0; i < 34; i++) {
  const angle = (i / 34) * Math.PI * 2 + (i % 3) * 0.11;
  const radius = 38 + (i % 5) * 27;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius * 0.78;
  if (roadSamples.some((p) => Math.hypot(p.x - x, p.z - z) < 13)) continue;
  const house = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 8), wallMaterial);
  body.position.y = 3;
  body.castShadow = quality.shadows;
  body.receiveShadow = true;
  const roof = new THREE.Mesh(pitchedRoof(11.6, 3.6, 9.6), roofMaterial);
  roof.position.y = 6;
  roof.castShadow = quality.shadows;
  const snowCap = new THREE.Mesh(pitchedRoof(11.7, 3.65, 9.7), snowRoofMaterial);
  snowCap.position.y = 6.16;
  snowCap.scale.set(1, 0.32, 1);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.9), new THREE.MeshStandardMaterial({ color: 0x7a6a5c, roughness: 1 }));
  chimney.position.set(2.6, 8.6, 0.8);
  chimney.castShadow = quality.shadows;
  house.add(body, roof, snowCap, chimney);
  for (let w = -1; w <= 1; w++) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.35), windowMaterial);
    win.position.set(w * 2.6, 3.2, 4.03);
    house.add(win);
  }
  house.position.set(x, 0, z);
  house.rotation.y = -angle + Math.PI / 2;
  scene.add(house);
  colliders.push({ x, z, r: 6.4 });
}


// Church spire landmark in the village.
{
  const church = new THREE.Group();
  const nave = new THREE.Mesh(new THREE.BoxGeometry(11, 8, 20), new THREE.MeshStandardMaterial({ color: 0xe9e2d4, roughness: 0.9 }));
  nave.position.y = 4;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(5, 17, 5), nave.material);
  tower.position.set(0, 8.5, -11);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.8, 9, 4), new THREE.MeshStandardMaterial({ color: 0x2c3438, roughness: 0.8, flatShading: true }));
  spire.position.set(0, 21.5, -11);
  spire.rotation.y = Math.PI / 4;
  church.add(nave, tower, spire);
  church.position.set(-42, 0, -38);
  church.rotation.y = 0.35;
  church.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = quality.shadows; });
  scene.add(church);
  colliders.push({ x: -42, z: -38, r: 11 });
}
// River strip + wooden bridge in the southeast.
{
  const riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(300, 0, 560), new THREE.Vector3(370, 0, 455),
    new THREE.Vector3(420, 0, 380), new THREE.Vector3(470, 0, 300), new THREE.Vector3(540, 0, 210),
  ]);
  const riverSamples = riverCurve.getSpacedPoints(60);
  const positions: number[] = [];
  const indices: number[] = [];
  riverSamples.forEach((pt, i) => {
    const next = riverSamples[Math.min(i + 1, riverSamples.length - 1)];
    const prev = riverSamples[Math.max(i - 1, 0)];
    const dx = next.x - prev.x; const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len; const nz = dx / len;
    const y = terrainHeight(pt.x, pt.z) + 0.1;
    positions.push(pt.x + nx * 9, y, pt.z + nz * 9, pt.x - nx * 9, y, pt.z - nz * 9);
    if (i < riverSamples.length - 1) indices.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 2, i * 2 + 3, i * 2 + 1);
  });
  const riverGeometry = new THREE.BufferGeometry();
  riverGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  riverGeometry.setIndex(indices);
  riverGeometry.computeVertexNormals();
  scene.add(new THREE.Mesh(riverGeometry, new THREE.MeshPhysicalMaterial({ color: 0x9fc4cc, roughness: 0.18, clearcoat: 0.7 })));
  const bridgeY = terrainHeight(420, 380) + 1.1;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(26, 0.7, 7), new THREE.MeshStandardMaterial({ color: 0x6d5138, roughness: 0.95 }));
  deck.position.set(420, bridgeY, 380);
  deck.rotation.y = -0.72;
  deck.castShadow = quality.shadows;
  scene.add(deck);
}
// Rocks scattered on slopes and in the quarry.
{
  const rockCount = quality.tier === 'balanced' ? 140 : 300;
  const rocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.4, 0),
    new THREE.MeshStandardMaterial({ color: 0x83878a, roughness: 1, flatShading: true }),
    rockCount,
  );
  const dummy = new THREE.Object3D();
  let placed = 0;
  let guard = 0;
  while (placed < rockCount && guard++ < rockCount * 25) {
    const inQuarry = random() < 0.4;
    const angle = random() * Math.PI * 2;
    const radius = inQuarry ? random() * QUARRY.r * 0.9 : 260 + random() * 300;
    const x = inQuarry ? QUARRY.x + Math.cos(angle) * radius : Math.cos(angle) * radius;
    const z = inQuarry ? QUARRY.z + Math.sin(angle) * radius : Math.sin(angle) * radius;
    if (roadSamples.some((pt) => Math.hypot(pt.x - x, pt.z - z) < 9)) continue;
    const scale = 0.5 + random() * 1.9;
    dummy.position.set(x, terrainHeight(x, z) + scale * 0.55, z);
    dummy.rotation.set(random() * 3, random() * 3, random() * 3);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    rocks.setMatrixAt(placed, dummy.matrix);
    if (scale > 1.1) colliders.push({ x, z, r: scale * 1.25 });
    placed++;
  }
  rocks.count = placed;
  rocks.castShadow = quality.shadows;
  scene.add(rocks);
}
// Zone signs.
function makeSign(text: string, x: number, z: number, rotationY: number) {
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512; signCanvas.height = 128;
  const ctx = signCanvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#22282b'; ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#c6a15b'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#f4f1ea'; ctx.font = '700 52px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);
  const texture = new THREE.CanvasTexture(signCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const group = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), boardMat);
  board.position.y = 2.6;
  const boardBack = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), boardMat);
  boardBack.position.set(0, 2.6, -0.04);
  boardBack.rotation.y = Math.PI;
  group.add(boardBack);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x4a382b, roughness: 1 }));
  post.position.y = 1.6;
  group.add(board, post);
  group.position.set(x, terrainHeight(x, z), z);
  group.rotation.y = rotationY;
  scene.add(group);
}
makeSign('VILLAGE', 30, 198, 0);
makeSign('FROZEN LAKE', -185, 70, Math.PI / 2);
makeSign('PINE FOREST', 245, 82, -Math.PI / 2);
makeSign('MOUNTAIN PASS', 14, -218, Math.PI);
makeSign('QUARRY', -300, -272, 0.7);
makeSign('SOUTH STRAIGHT', 110, 428, 0);


// Village lamps, fences, snowbanks, chimney smoke.
{
  const lampPost = new THREE.CylinderGeometry(0.09, 0.12, 4.6, 8);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x23282b, roughness: 0.7, metalness: 0.5 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 2.8 });
  const lampPositions: Array<[number, number]> = [];
  for (let z = -170; z <= 190; z += 45) lampPositions.push([z % 90 === 0 ? -7 : 7, z]);
  for (let x = -130; x <= 140; x += 45) lampPositions.push([x, 12]);
  const posts = new THREE.InstancedMesh(lampPost, lampMat, lampPositions.length);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 14, 10), bulbMat, lampPositions.length);
  const dummy = new THREE.Object3D();
  lampPositions.forEach(([x, z], i) => {
    const y = terrainHeight(x, z);
    dummy.position.set(x, y + 2.3, z); dummy.rotation.set(0,0,0); dummy.scale.setScalar(1);
    dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix);
    dummy.position.y = y + 4.75; dummy.updateMatrix(); bulbs.setMatrixAt(i, dummy.matrix);
    colliders.push({ x, z, r: 0.35 });
  });
  posts.castShadow = quality.shadows;
  scene.add(posts, bulbs);
  for (const [x, z] of [[0, 60], [0, -60], [-60, 20], [70, 30]] as const) {
    const light = new THREE.PointLight(0xffbe78, 260, 55, 1.9);
    light.position.set(x, terrainHeight(x, z) + 5, z);
    scene.add(light);
  }
  // Snowbanks along ring + forest roads.
  const bankGeometry = new THREE.SphereGeometry(1, 10, 7);
  const bankMaterial = new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: 0.96 });
  const bankLines = [roadPolylines[0], roadPolylines[4], roadPolylines[6]];
  const bankCount = 420;
  const banks = new THREE.InstancedMesh(bankGeometry, bankMaterial, bankCount);
  let bi = 0;
  for (const line of bankLines) {
    for (let i = 0; i < line.length && bi < bankCount; i += 2) {
      const pt = line[i];
      const side = bi % 2 === 0 ? 1 : -1;
      const bx = pt.x + side * 5.4;
      const bz = pt.z + (bi % 3 - 1) * 2;
      dummy.position.set(bx, terrainHeight(bx, bz) + 0.25, bz);
      dummy.rotation.set(0, bi * 1.7, 0);
      dummy.scale.set(2.6 + (bi % 4) * 0.5, 0.85, 1.5);
      dummy.updateMatrix();
      banks.setMatrixAt(bi++, dummy.matrix);
    }
  }
  banks.count = bi;
  banks.castShadow = quality.shadows;
  banks.receiveShadow = true;
  scene.add(banks);
  // Fences around village plots.
  const fenceMat = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 1 });
  const fencePosts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1.15, 0.16), fenceMat, 160);
  let fi = 0;
  for (let i = 0; i < 160; i++) {
    const angle = (i / 160) * Math.PI * 2;
    const radius = 168 + Math.sin(i * 2.3) * 14;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius * 0.85;
    if (roadSamples.some((pt) => Math.hypot(pt.x - x, pt.z - z) < 7)) continue;
    dummy.position.set(x, terrainHeight(x, z) + 0.55, z);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    fencePosts.setMatrixAt(fi++, dummy.matrix);
  }
  fencePosts.count = fi;
  scene.add(fencePosts);
}

// Alpen G Offroad starter SUV (Phase 3 detailed model).
const carModel = createAlpenG(quality.shadows);
const car = carModel.group;
const carBody = carModel.body;
const wheels = carModel.wheels;
scene.add(car);
const contactShadow = new THREE.Mesh(
  new THREE.CircleGeometry(2.45, 28),
  new THREE.MeshBasicMaterial({ color: 0x2c3438, transparent: true, opacity: 0.16, depthWrite: false }),
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.scale.set(0.82, 1.25, 1);
scene.add(contactShadow);

const snowGeometry = new THREE.BufferGeometry();
const snowPositions = new Float32Array(quality.particles * 3);
for (let i = 0; i < quality.particles; i++) {
  snowPositions[i * 3] = (random() - 0.5) * 380;
  snowPositions[i * 3 + 1] = random() * 95;
  snowPositions[i * 3 + 2] = (random() - 0.5) * 380;
}
snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
scene.add(new THREE.Points(
  snowGeometry,
  new THREE.PointsMaterial({ color: 0xffffff, size: 0.55, transparent: true, opacity: 0.78, depthWrite: false }),
));

const vehicle = new VehicleState();
const input = new Input();
input.onReset = () => vehicle.reset();
document.querySelector('#reset-button')?.addEventListener('click', () => vehicle.reset());

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-touch]')) {
  const action = button.dataset.touch;
  const set = (active: boolean) => {
    button.classList.toggle('active', active);
    if (action === 'throttle') input.touch.throttle = active ? 1 : 0;
    if (action === 'brake') input.touch.brake = active ? 1 : 0;
    if (action === 'handbrake') input.touch.handbrake = active;
    if (action === 'left') input.touch.steer = active ? -1 : (input.touch.steer < 0 ? 0 : input.touch.steer);
    if (action === 'right') input.touch.steer = active ? 1 : (input.touch.steer > 0 ? 0 : input.touch.steer);
  };
  button.addEventListener('pointerdown', (event) => { event.preventDefault(); button.setPointerCapture(event.pointerId); set(true); });
  button.addEventListener('pointerup', () => set(false));
  button.addEventListener('pointercancel', () => set(false));
  button.addEventListener('lostpointercapture', () => set(false));
}

function surfaceAt(x: number, z: number): { grip: number; label: string } {
  let nearestRoad = Infinity;
  for (const p of roadSamples) nearestRoad = Math.min(nearestRoad, Math.hypot(p.x - x, p.z - z));
  if (nearestRoad < 4.6) return { grip: 1, label: 'Packed snow' };
  const lakeDistance = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  if (lakeDistance < 0.98) return { grip: 0.36, label: 'Lake ice' };
  if (Math.hypot(x - 420, z - 380) < 13) return { grip: 0.72, label: 'Bridge wood' };
  if (Math.hypot(x - QUARRY.x, z - QUARRY.z) < QUARRY.r) return { grip: 0.86, label: 'Quarry gravel' };
  if (nearestRoad < 8.5) return { grip: 0.82, label: 'Loose snow' };
  return { grip: 0.68, label: 'Deep snow' };
}

function collide() {
  const boundary = Math.hypot(vehicle.x, vehicle.z);
  if (boundary > 575) {
    vehicle.x *= 575 / boundary;
    vehicle.z *= 575 / boundary;
    vehicle.vx *= 0.45;
    vehicle.vz *= 0.45;
  }
  for (const collider of colliders) {
    const dx = vehicle.x - collider.x;
    const dz = vehicle.z - collider.z;
    const distance = Math.hypot(dx, dz);
    const minDistance = collider.r + 1.15;
    if (distance > 0.001 && distance < minDistance) {
      vehicle.x = collider.x + (dx / distance) * minDistance;
      vehicle.z = collider.z + (dz / distance) * minDistance;
      const into = (vehicle.vx * dx + vehicle.vz * dz) / distance;
      if (into < 0) {
        vehicle.vx -= (into * dx) / distance * 1.25;
        vehicle.vz -= (into * dz) / distance * 1.25;
        vehicle.vx *= 0.72;
        vehicle.vz *= 0.72;
      }
    }
  }
}

function drawMinimap() {
  if (!minimapCanvas) return;
  const ctx = minimapCanvas.getContext('2d');
  if (!ctx) return;
  const size = minimapCanvas.width;
  const scale = size / 1260;
  const mapX = (x: number) => size / 2 + x * scale;
  const mapY = (z: number) => size / 2 + z * scale;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(191,217,222,0.82)';
  ctx.beginPath();
  ctx.ellipse(mapX(LAKE.x), mapY(LAKE.z), LAKE.rx * scale, LAKE.rz * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(154,145,132,0.8)';
  ctx.beginPath();
  ctx.arc(mapX(QUARRY.x), mapY(QUARRY.z), QUARRY.r * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(38,59,52,0.75)';
  ctx.beginPath();
  ctx.arc(mapX(390), mapY(170), 235 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,241,234,0.92)';
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  for (const line of roadPolylines) {
    ctx.beginPath();
    line.forEach((p, index) => {
      if (index === 0) ctx.moveTo(mapX(p.x), mapY(p.z));
      else ctx.lineTo(mapX(p.x), mapY(p.z));
    });
    ctx.stroke();
  }
  if (activeRoute) {
    ctx.strokeStyle = '#c6a15b';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    activeRoute.points.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(mapX(pt.x), mapY(pt.z));
      else ctx.lineTo(mapX(pt.x), mapY(pt.z));
    });
    ctx.stroke();
  }
  ctx.fillStyle = '#c6a15b';
  for (const poi of POIS) {
    ctx.beginPath();
    ctx.arc(mapX(poi.x), mapY(poi.z), poi.kind === 'home' ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(mapX(vehicle.x), mapY(vehicle.z));
  ctx.rotate(Math.atan2(Math.sin(vehicle.heading), -Math.cos(vehicle.heading)));
  ctx.fillStyle = '#c6a15b';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}


// Snow spray + tyre tracks: early realism feedback, expanded in Phase 4.
const SPRAY_COUNT = 700;
const sprayPositions = new Float32Array(SPRAY_COUNT * 3).fill(-100);
const sprayVelocities = new Float32Array(SPRAY_COUNT * 3);
const sprayLife = new Float32Array(SPRAY_COUNT);
let sprayCursor = 0;
const sprayGeometry = new THREE.BufferGeometry();
sprayGeometry.setAttribute('position', new THREE.BufferAttribute(sprayPositions, 3));
scene.add(new THREE.Points(sprayGeometry, new THREE.PointsMaterial({
  color: 0xffffff, size: 0.32, transparent: true, opacity: 0.82, depthWrite: false,
})));
function spawnSpray(x: number, z: number, vx: number, vz: number, strength: number) {
  const i = sprayCursor;
  sprayCursor = (sprayCursor + 1) % SPRAY_COUNT;
  sprayPositions[i * 3] = x;
  sprayPositions[i * 3 + 1] = terrainHeight(x, z) + 0.35;
  sprayPositions[i * 3 + 2] = z;
  sprayVelocities[i * 3] = vx + (Math.random() - 0.5) * 2.4 * strength;
  sprayVelocities[i * 3 + 1] = 1.6 + Math.random() * 3.2 * strength;
  sprayVelocities[i * 3 + 2] = vz + (Math.random() - 0.5) * 2.4 * strength;
  sprayLife[i] = 0.45 + Math.random() * 0.55;
}
const TRACK_COUNT = 900;
const tracks = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(0.36, 1.15),
  new THREE.MeshBasicMaterial({ color: 0xa79f8d, transparent: true, opacity: 0.34, depthWrite: false }),
  TRACK_COUNT,
);
tracks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
{
  const dummy = new THREE.Object3D();
  dummy.position.set(0, -10, 0);
  dummy.updateMatrix();
  for (let i = 0; i < TRACK_COUNT; i++) tracks.setMatrixAt(i, dummy.matrix);
}
scene.add(tracks);
let trackCursor = 0;
let lastTrackX = vehicle.x;
let lastTrackZ = vehicle.z;
const trackDummy = new THREE.Object3D();
trackDummy.rotation.order = 'YXZ';


// ---- Phase 5: full map + GPS ----
const gps = new Gps(roadPolylines, ROADS.map((r) => r.closed));
let activeRoute: Route | null = null;
let destination: { x: number; z: number; name: string } | null = null;
let mapOpen = false;
let routeRecalcTimer = 0;
const fullMapEl = document.querySelector<HTMLElement>('#full-map');
const mapCanvas = document.querySelector<HTMLCanvasElement>('#map-canvas');
const poiListEl = document.querySelector<HTMLElement>('#poi-list');
const routeChip = document.querySelector<HTMLElement>('#route-chip');
const routeText = document.querySelector<HTMLElement>('#route-text');
const zoneToast = document.querySelector<HTMLElement>('#zone-toast');
let currentZone = '';
let zoneToastTimer = 0;

// Gold challenge flags in the world.
const flagMeshes: THREE.Mesh[] = [];
for (const poi of POIS) {
  if (poi.kind !== 'challenge') continue;
  const group = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 4.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x2a2e30, roughness: 0.6, metalness: 0.5 }),
  );
  pole.position.y = 2.3;
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0);
  flagShape.lineTo(1.7, -0.42);
  flagShape.lineTo(0, -0.85);
  flagShape.closePath();
  const flag = new THREE.Mesh(
    new THREE.ShapeGeometry(flagShape),
    new THREE.MeshStandardMaterial({ color: 0xc6a15b, side: THREE.DoubleSide, roughness: 0.7 }),
  );
  flag.position.y = 4.55;
  group.add(pole, flag);
  group.position.set(poi.x, terrainHeight(poi.x, poi.z), poi.z);
  scene.add(group);
  flagMeshes.push(flag);
}
// Destination beacon.
const beacon = new THREE.Group();
{
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.6, 46, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xc6a15b, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
  );
  column.position.y = 23;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.16, 10, 40),
    new THREE.MeshBasicMaterial({ color: 0xc6a15b }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.4;
  beacon.add(column, ring);
  beacon.visible = false;
  scene.add(beacon);
}

function formatDistance(metres: number) {
  return metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres)} m`;
}
function setDestination(x: number, z: number, name: string) {
  destination = { x, z, name };
  activeRoute = gps.route(vehicle.x, vehicle.z, x, z);
  beacon.position.set(x, terrainHeight(x, z), z);
  beacon.visible = true;
  if (routeChip) routeChip.hidden = false;
  updateRouteChip();
}
function clearRoute() {
  destination = null;
  activeRoute = null;
  beacon.visible = false;
  if (routeChip) routeChip.hidden = true;
}
function updateRouteChip() {
  if (!destination || !activeRoute || !routeText) return;
  const remaining = Math.hypot(destination.x - vehicle.x, destination.z - vehicle.z);
  const etaMin = Math.max(1, Math.round(activeRoute.etaSeconds / 60));
  routeText.textContent = `${destination.name} · ${formatDistance(remaining)} · route ${formatDistance(activeRoute.distance)} · ~${etaMin} min`;
}
function updateRouteProgress(delta: number) {
  if (!destination || !activeRoute) return;
  const remaining = Math.hypot(destination.x - vehicle.x, destination.z - vehicle.z);
  if (remaining < 20) {
    showToast(`Arrived · ${destination.name}`);
    clearRoute();
    return;
  }
  routeRecalcTimer -= delta;
  if (routeRecalcTimer <= 0) {
    routeRecalcTimer = 2.5;
    let nearest = Infinity;
    for (const pt of activeRoute.points) nearest = Math.min(nearest, Math.hypot(pt.x - vehicle.x, pt.z - vehicle.z));
    if (nearest > 65) {
      activeRoute = gps.route(vehicle.x, vehicle.z, destination.x, destination.z);
    }
    updateRouteChip();
  }
}
function showToast(text: string) {
  if (!zoneToast) return;
  zoneToast.textContent = text;
  zoneToast.hidden = false;
  zoneToastTimer = 3.2;
}
function zoneAt(x: number, z: number): string {
  if (Math.hypot(x, z) < 195) return 'Village';
  if (Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) < 1) return 'Frozen Lake';
  if (Math.hypot(x - QUARRY.x, z - QUARRY.z) < QUARRY.r) return 'Quarry';
  if (z < -230) return 'Mountain Pass';
  if (Math.hypot(x - 390, z - 170) < 235) return 'Pine Forest';
  if (z > 390) return 'South Shore';
  if (x > 300 && z > 260) return 'River Bridge';
  return 'Snow Valley';
}
function updateZoneToast() {
  const zone = zoneAt(vehicle.x, vehicle.z);
  if (zone !== currentZone) {
    currentZone = zone;
    showToast(zone);
  }
  if (zoneToastTimer > 0) {
    zoneToastTimer -= 1 / 60;
    if (zoneToastTimer <= 0 && zoneToast) zoneToast.hidden = true;
  }
}

// Full map view state.
const mapView = { cx: 0, cz: 0, scale: 0.62 };
function mapToScreen(x: number, z: number, w: number, h: number) {
  return { sx: w / 2 + (x - mapView.cx) * mapView.scale, sy: h / 2 + (z - mapView.cz) * mapView.scale };
}
function screenToMap(sx: number, sy: number, w: number, h: number) {
  return { x: mapView.cx + (sx - w / 2) / mapView.scale, z: mapView.cz + (sy - h / 2) / mapView.scale };
}
function drawFullMap() {
  if (!mapCanvas) return;
  const rect = mapCanvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio, 2);
  const w = Math.max(50, Math.floor(rect.width));
  const h = Math.max(50, Math.floor(rect.height));
  if (mapCanvas.width !== w * dpr || mapCanvas.height !== h * dpr) {
    mapCanvas.width = w * dpr;
    mapCanvas.height = h * dpr;
  }
  const ctx = mapCanvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#e9e6dc';
  ctx.fillRect(0, 0, w, h);
  const P = (x: number, z: number) => mapToScreen(x, z, w, h);
  // Zones.
  const zoneFill = (x: number, z: number, rx: number, rz: number, color: string) => {
    const c = P(x, z);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(c.sx, c.sy, rx * mapView.scale, rz * mapView.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  zoneFill(LAKE.x, LAKE.z, LAKE.rx, LAKE.rz, '#b9d4db');
  zoneFill(QUARRY.x, QUARRY.z, QUARRY.r, QUARRY.r, '#c9bda9');
  zoneFill(390, 170, 235, 235, '#cfd8cc');
  zoneFill(0, 0, 195, 195, '#efe9da');
  // Mountain edge.
  ctx.strokeStyle = 'rgba(90,100,105,0.55)';
  ctx.lineWidth = 14;
  const tl = P(-590, -590);
  const br = P(590, 590);
  ctx.strokeRect(tl.sx, tl.sy, br.sx - tl.sx, br.sy - tl.sy);
  // Roads.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const line of roadPolylines) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(3, 7.4 * mapView.scale);
    ctx.beginPath();
    line.forEach((pt, i) => {
      const s = P(pt.x, pt.z);
      if (i === 0) ctx.moveTo(s.sx, s.sy); else ctx.lineTo(s.sx, s.sy);
    });
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,112,96,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // Route.
  if (activeRoute) {
    ctx.strokeStyle = '#b98c3e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    activeRoute.points.forEach((pt, i) => {
      const s = P(pt.x, pt.z);
      if (i === 0) ctx.moveTo(s.sx, s.sy); else ctx.lineTo(s.sx, s.sy);
    });
    ctx.stroke();
  }
  // Labels.
  ctx.fillStyle = 'rgba(34,40,43,0.78)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = (text: string, x: number, z: number) => {
    const s = P(x, z);
    ctx.fillText(text, s.sx, s.sy);
  };
  label('VILLAGE', 0, -120);
  label('FROZEN LAKE', LAKE.x, LAKE.z + 150);
  label('PINE FOREST', 390, 330);
  label('MOUNTAIN PASS', 0, -470);
  label('QUARRY', QUARRY.x, QUARRY.z - 120);
  label('SOUTH SHORE', 0, 500);
  // POI markers.
  for (const poi of POIS) {
    const s = P(poi.x, poi.z);
    ctx.fillStyle = poi.kind === 'home' ? '#22282b' : poi.kind === 'viewpoint' ? '#5b7a86' : '#c6a15b';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.sx, s.sy, poi.kind === 'challenge' ? 8 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (poi.kind === 'challenge') {
      ctx.fillStyle = '#22282b';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.fillText('!', s.sx, s.sy + 3.5);
    }
  }
  if (destination) {
    const s = P(destination.x, destination.z);
    ctx.fillStyle = '#b98c3e';
    ctx.beginPath();
    ctx.moveTo(s.sx, s.sy - 16);
    ctx.lineTo(s.sx + 9, s.sy - 4);
    ctx.lineTo(s.sx - 9, s.sy - 4);
    ctx.closePath();
    ctx.fill();
  }
  // Player arrow.
  const player = P(vehicle.x, vehicle.z);
  ctx.save();
  ctx.translate(player.sx, player.sy);
  ctx.rotate(Math.atan2(Math.sin(vehicle.heading), -Math.cos(vehicle.heading)));
  ctx.fillStyle = '#22282b';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(8, 10);
  ctx.lineTo(0, 5);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // Compass + scale.
  ctx.fillStyle = '#22282b';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('N ↑', 16, 28);
  const scaleMetres = 200;
  ctx.fillRect(16, h - 24, scaleMetres * mapView.scale, 4);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('200 m', 16, h - 32);
}
function setMapOpen(open: boolean) {
  mapOpen = open;
  if (fullMapEl) fullMapEl.hidden = !open;
  if (open) {
    mapView.cx = vehicle.x * 0.35;
    mapView.cz = vehicle.z * 0.35;
    drawFullMap();
  }
}
document.querySelector('#minimap')?.addEventListener('click', () => setMapOpen(true));
document.querySelector('#map-close')?.addEventListener('click', () => setMapOpen(false));
document.querySelector('#route-clear')?.addEventListener('click', () => clearRoute());
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyM') setMapOpen(!mapOpen);
  if (event.code === 'Escape' && mapOpen) setMapOpen(false);
});
if (poiListEl) {
  for (const poi of POIS) {
    const button = document.createElement('button');
    button.type = 'button';
    const canFastTravel = poi.kind !== 'challenge';
    button.innerHTML = `<strong>${poi.name}</strong><span>${poi.detail}</span>` +
      `<span class="poi-actions"><em data-act="route">Set GPS route</em>${canFastTravel ? '<em data-act="travel">Fast travel</em>' : ''}</span>`;
    button.addEventListener('click', (event) => {
      const act = (event.target as HTMLElement).dataset.act;
      if (act === 'travel') {
        vehicle.reset(poi.x, poi.z, Math.PI);
        clearRoute();
        setMapOpen(false);
        showToast(poi.name);
      } else {
        setDestination(poi.x, poi.z, poi.name);
        drawFullMap();
      }
    });
    poiListEl.appendChild(button);
  }
}
if (mapCanvas) {
  let dragStart: { x: number; y: number; cx: number; cz: number; moved: boolean } | null = null;
  mapCanvas.addEventListener('pointerdown', (event) => {
    dragStart = { x: event.clientX, y: event.clientY, cx: mapView.cx, cz: mapView.cz, moved: false };
    mapCanvas.setPointerCapture(event.pointerId);
  });
  mapCanvas.addEventListener('pointermove', (event) => {
    if (!dragStart) return;
    const dx = event.clientX - dragStart.x;
    const dy = event.clientY - dragStart.y;
    if (Math.hypot(dx, dy) > 6) dragStart.moved = true;
    if (dragStart.moved) {
      mapView.cx = dragStart.cx - dx / mapView.scale;
      mapView.cz = dragStart.cz - dy / mapView.scale;
      drawFullMap();
    }
  });
  mapCanvas.addEventListener('pointerup', (event) => {
    if (dragStart && !dragStart.moved) {
      const rect = mapCanvas.getBoundingClientRect();
      const world = screenToMap(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
      const nearPoi = POIS.find((poi) => Math.hypot(poi.x - world.x, poi.z - world.z) < 26 / mapView.scale + 14);
      if (nearPoi) setDestination(nearPoi.x, nearPoi.z, nearPoi.name);
      else setDestination(
        Math.max(-575, Math.min(575, world.x)),
        Math.max(-575, Math.min(575, world.z)),
        'Pin',
      );
      drawFullMap();
    }
    dragStart = null;
  });
  mapCanvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    mapView.scale = Math.max(0.28, Math.min(2.6, mapView.scale * (event.deltaY < 0 ? 1.14 : 0.88)));
    drawFullMap();
  }, { passive: false });
}



// ---- Phase 6: home, garage door, name, save ----
let save: SaveData = loadSave() ?? defaultSave('Driver');
let gameStarted = false;
let garageOpen = false;
const HOME = { x: 58, z: 224, garageX: 46, garageZ: 224 };
let garageDoorOpen = 0;
let garageDoorManual: boolean | null = null;
const garageDoorSegments: THREE.Mesh[] = [];
let garageLight: THREE.PointLight | null = null;
let nameplateTexture: THREE.CanvasTexture | null = null;
let nameplateCanvas: HTMLCanvasElement | null = null;
function drawNameplate() {
  if (!nameplateCanvas || !nameplateTexture) return;
  const ctx = nameplateCanvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#22282b'; ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#c6a15b'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#f4f1ea'; ctx.font = '800 54px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(save.name.toUpperCase(), 256, 66);
  nameplateTexture.needsUpdate = true;
}
{
  const homeGroup = new THREE.Group();
  const baseY = terrainHeight(HOME.x, HOME.z);
  const wall = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.92 });
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTexture(), roughness: 0.95 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf5f2ea, roughness: 0.94 });
  const warmWindow = new THREE.MeshStandardMaterial({ color: 0xffc978, emissive: 0xff9d3c, emissiveIntensity: 2.2 });
  const house = new THREE.Mesh(new THREE.BoxGeometry(13, 6.5, 10), wall);
  house.position.set(10, 3.25, 0);
  const roof = new THREE.Mesh(pitchedRoof(14.6, 4.2, 11.4), roofMat);
  roof.position.set(10, 6.5, 0);
  const snowCap = new THREE.Mesh(pitchedRoof(14.7, 4.25, 11.5), snowMat);
  snowCap.position.set(10, 6.68, 0);
  snowCap.scale.set(1, 0.3, 1);
  const porch = new THREE.Mesh(new THREE.BoxGeometry(8, 0.35, 3.2), wall);
  porch.position.set(10, 3.1, -6.2);
  homeGroup.add(house, roof, snowCap, porch);
  for (const wx of [5.5, 10, 14.5]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.7), warmWindow);
    win.position.set(wx, 3.4, -5.03);
    win.rotation.y = Math.PI;
    homeGroup.add(win);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3, 0.14), new THREE.MeshStandardMaterial({ color: 0x2c3438, roughness: 0.8 }));
  door.position.set(10, 1.5, -5.05);
  homeGroup.add(door);
  // Attached garage: walls, interior, roller door facing north (-Z local).
  const garageWall = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.9 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(11, 0.18, 13), new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: 0.95 }));
  floor.position.set(-6, 0.09, 0);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11, 5.2, 0.35), garageWall);
  backWall.position.set(-6, 2.6, 6.4);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 13), garageWall);
  sideL.position.set(-11.4, 2.6, 0);
  const sideR = sideL.clone();
  sideR.position.x = -0.6;
  const garageRoof = new THREE.Mesh(pitchedRoof(12.4, 2.6, 14), roofMat);
  garageRoof.position.set(-6, 5.2, 0);
  homeGroup.add(floor, backWall, sideL, sideR, garageRoof);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x3a4247, roughness: 0.55, metalness: 0.55 });
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.78, 0.16), doorMat);
    seg.position.set(-6, 0.45 + i * 0.8, -6.45);
    homeGroup.add(seg);
    garageDoorSegments.push(seg);
  }
  const bench = new THREE.Mesh(new THREE.BoxGeometry(7, 1.05, 1.1), wall);
  bench.position.set(-6, 0.55, 5.6);
  homeGroup.add(bench);
  for (let i = 0; i < 4; i++) {
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.22, 10, 24), new THREE.MeshStandardMaterial({ color: 0x171a1c, roughness: 0.95 }));
    tyre.rotation.x = Math.PI / 2;
    tyre.position.set(-10.2, 0.3 + i * 0.46, 4.6);
    homeGroup.add(tyre);
  }
  for (const [px, color] of [[-9, 0xc6a15b], [-6, 0x8f2f35], [-3, 0x33566b]] as const) {
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.3), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
    poster.position.set(px, 3.2, 6.2);
    poster.rotation.y = Math.PI;
    homeGroup.add(poster);
  }
  garageLight = new THREE.PointLight(0xffc98a, 0, 30, 1.8);
  garageLight.position.set(-6, 4.4, 0);
  homeGroup.add(garageLight);
  // Nameplate by the driveway.
  nameplateCanvas = document.createElement('canvas');
  nameplateCanvas.width = 512; nameplateCanvas.height = 128;
  nameplateTexture = new THREE.CanvasTexture(nameplateCanvas);
  nameplateTexture.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshStandardMaterial({ map: nameplateTexture, roughness: 0.8 }));
  plate.position.set(2.5, 1.7, -8.6);
  plate.rotation.y = Math.PI;
  const platePost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.8, 8), wall);
  platePost.position.set(2.5, 0.9, -8.55);
  homeGroup.add(plate, platePost);
  const driveway = new THREE.Mesh(new THREE.PlaneGeometry(10, 24), new THREE.MeshStandardMaterial({ color: 0xcfc9ba, roughness: 0.92 }));
  driveway.rotation.x = -Math.PI / 2;
  driveway.position.set(-6, 0.06, -16);
  homeGroup.add(driveway);
  homeGroup.position.set(HOME.x, baseY, HOME.z);
  homeGroup.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = quality.shadows; o.receiveShadow = true; } });
  scene.add(homeGroup);
  colliders.push({ x: HOME.x + 10, z: HOME.z, r: 8.5 });
  drawNameplate();
}
const PAINTS = ['#f7f5ef', '#8f2f35', '#22282b', '#33566b', '#3f5a43', '#c6a15b', '#7d8a99', '#5b3a5e'];
function applySaveToWorld() {
  drawNameplate();
  const color = save.carColors[save.currentCar] ?? '#f7f5ef';
  carModel.paintMaterial.color.set(color);
  applyTimeOfDay(save.timeOfDay);
  const title = document.querySelector('#garage-title');
  if (title) title.textContent = `${save.name}'s Garage`;
  const stats = document.querySelector('#garage-stats');
  if (stats) stats.textContent = `Level ${save.level} · ${save.xp} XP · ${save.credits.toLocaleString()} credits · Alpen G Offroad · ${save.garageSlots} garage slots`;
  document.querySelectorAll<HTMLButtonElement>('#paint-row button').forEach((b) => {
    b.classList.toggle('selected', b.dataset.color === color);
  });
}
function persist(toast = false) {
  storeSave(save);
  if (toast) showToast('Saved');
}
function applyTimeOfDay(mode: SaveData['timeOfDay']) {
  save.timeOfDay = mode;
  const uniforms = (window as unknown as { __skyUniforms?: Record<string, { value: THREE.Color }> }).__skyUniforms;
  if (mode === 'day') {
    sun.intensity = 3.4; sun.color.set(0xffe3b0); hemisphere.intensity = 1.0;
    scene.fog = new THREE.FogExp2(0xd7e0e2, 0.00032);
    uniforms?.topColor.value.set(0x3d6f9e); uniforms?.horizonColor.value.set(0xf2e8d5);
  } else if (mode === 'dusk') {
    sun.intensity = 1.7; sun.color.set(0xff9d5c); hemisphere.intensity = 0.72;
    scene.fog = new THREE.FogExp2(0xc7a58e, 0.00045);
    uniforms?.topColor.value.set(0x46586e); uniforms?.horizonColor.value.set(0xe8a56f);
  } else {
    sun.intensity = 0.32; sun.color.set(0x9db8d8); hemisphere.intensity = 0.34;
    scene.fog = new THREE.FogExp2(0x1d2833, 0.0006);
    uniforms?.topColor.value.set(0x0d1622); uniforms?.horizonColor.value.set(0x2c3a48);
  }
}
function startGame() {
  gameStarted = true;
  const title = document.querySelector<HTMLElement>('#title-screen');
  if (title) title.hidden = true;
  vehicle.reset(40, 205, Math.PI);
  applySaveToWorld();
  applyTimeOfDay('day');
  applyCarVisual();
  gameAudio.start();
  showToast(`Welcome, ${save.name}`);
}
{
  const existing = loadSave();
  const continueButton = document.querySelector<HTMLButtonElement>('#continue-button');
  const nameInput = document.querySelector<HTMLInputElement>('#name-input');
  const heading = document.querySelector('#title-heading');
  if (existing && continueButton) {
    continueButton.hidden = false;
    continueButton.textContent = `Continue as ${existing.name}`;
    if (heading) heading.textContent = `Welcome back, ${existing.name}`;
    if (nameInput) nameInput.value = existing.name;
  }
  continueButton?.addEventListener('click', () => {
    save = loadSave() ?? save;
    startGame();
  });
  document.querySelector('#new-game-button')?.addEventListener('click', () => {
    const name = (nameInput?.value.trim() || 'Driver').slice(0, 16);
    save = defaultSave(name.length >= 2 ? name : 'Driver');
    persist();
    startGame();
  });
  nameInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') document.querySelector<HTMLButtonElement>('#new-game-button')?.click();
  });
  document.querySelector('#export-button')?.addEventListener('click', () => {
    const area = document.querySelector<HTMLTextAreaElement>('#save-code');
    if (area) area.value = exportSave(save);
  });
  document.querySelector('#import-button')?.addEventListener('click', () => {
    const area = document.querySelector<HTMLTextAreaElement>('#save-code');
    const imported = area ? importSave(area.value) : null;
    if (imported) {
      save = imported;
      persist();
      startGame();
    } else {
      showToast('That save code did not work');
    }
  });
  const paintRow = document.querySelector('#paint-row');
  if (paintRow) {
    for (const color of PAINTS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.color = color;
      button.style.background = color;
      button.title = color;
      button.addEventListener('click', () => {
        save.carColors[save.currentCar] = color;
        applySaveToWorld();
        persist(true);
      });
      paintRow.appendChild(button);
    }
  }
  document.querySelector('#garage-close')?.addEventListener('click', () => { garageOpen = false; const el = document.querySelector<HTMLElement>('#garage-panel'); if (el) el.hidden = true; });
  document.querySelector('#save-button')?.addEventListener('click', () => persist(true));
  document.querySelector('#sleep-button')?.addEventListener('click', () => {
    const order: Array<SaveData['timeOfDay']> = ['day', 'dusk', 'night'];
    const next = order[(order.indexOf(save.timeOfDay) + 1) % order.length];
    applyTimeOfDay(next);
    persist();
    showToast(next === 'day' ? 'Morning' : next === 'dusk' ? 'Dusk' : 'Night');
  });
  document.querySelector('#open-map-button')?.addEventListener('click', () => {
    garageOpen = false;
    const el = document.querySelector<HTMLElement>('#garage-panel');
    if (el) el.hidden = true;
    setMapOpen(true);
  });
}
function nearHome() {
  return Math.hypot(vehicle.x - HOME.garageX, vehicle.z - (HOME.garageZ - 10)) < 24;
}
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyE' && gameStarted && nearHome() && !nearestChallenge()) {
    garageOpen = !garageOpen;
    const el = document.querySelector<HTMLElement>('#garage-panel');
    if (el) el.hidden = !garageOpen;
    if (garageOpen) { applySaveToWorld(); renderGarageCars(); }
  }
  if (event.code === 'KeyG' && gameStarted && nearHome()) {
    garageDoorManual = garageDoorOpen < 0.5;
  }
});
function challengePromptActive() { return challengePromptText !== ''; }
function updateHome(delta: number) {
  const doorX = HOME.x - 6;
  const doorZ = HOME.z - 6.45;
  const distance = Math.hypot(vehicle.x - doorX, vehicle.z - doorZ);
  const shouldOpen = garageDoorManual ?? distance < 17;
  if (distance > 42) garageDoorManual = null;
  garageDoorOpen += ((shouldOpen ? 1 : 0) - garageDoorOpen) * Math.min(1, delta * 1.7);
  garageDoorSegments.forEach((seg, i) => {
    const lift = garageDoorOpen * (5.1 - i * 0.28);
    seg.position.y = 0.45 + i * 0.8 + lift;
    seg.visible = garageDoorOpen < 0.96 || i > 3;
  });
  if (garageLight) garageLight.intensity = garageDoorOpen * 180;
  const prompt = document.querySelector<HTMLElement>('#prompt-chip');
  if (prompt) {
    if (gameStarted && nearHome() && !garageOpen && !mapOpen) {
      prompt.hidden = false;
      prompt.textContent = 'E · Garage and home   G · Garage door';
    } else if (!challengePromptActive()) {
      prompt.hidden = true;
    }
  }
}



// ---- Phases 7-8: challenges, levels, collectibles ----
let briefingChallenge: Challenge | null = null;
let activeChallenge: Challenge | null = null;
let challengeTime = 0;
let challengeGate = 0;
let challengeScore = 0;
let driftCombo = 1;
let countdownTimer = 0;
let challengePromptText = '';
let lastCarY = 0;
let airTime = 0;
const gateGroup = new THREE.Group();
{
  const postMat = new THREE.MeshStandardMaterial({ color: 0xc6a15b, emissive: 0x8a6420, emissiveIntensity: 0.7 });
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 5.4, 10), postMat);
    post.position.set(side * 5.2, 2.7, 0);
    gateGroup.add(post);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.5, 0.3), postMat);
  bar.position.y = 5.3;
  gateGroup.add(bar);
  gateGroup.visible = false;
  scene.add(gateGroup);
}
const collectibleMeshes = new Map<string, THREE.Group>();
GOLDEN_FLAGS.forEach(([x, z], i) => {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), new THREE.MeshStandardMaterial({ color: 0x2a2e30 }));
  pole.position.y = 1.3;
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.7), new THREE.MeshStandardMaterial({ color: 0xe3b95c, emissive: 0x9a7422, emissiveIntensity: 0.8, side: THREE.DoubleSide }));
  flag.position.set(0.6, 2.25, 0);
  group.add(pole, flag);
  group.position.set(x, terrainHeight(x, z), z);
  scene.add(group);
  collectibleMeshes.set(`flag-${i}`, group);
});
function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const sec = seconds - m * 60;
  return `${m}:${sec.toFixed(1).padStart(4, '0')}`;
}
function nearestChallenge(): Challenge | null {
  let best: Challenge | null = null;
  let bestDist = 22;
  for (const challenge of CHALLENGES) {
    const d = Math.hypot(vehicle.x - challenge.start[0], vehicle.z - challenge.start[1]);
    if (d < bestDist) { bestDist = d; best = challenge; }
  }
  return best;
}
function openBriefing(challenge: Challenge) {
  briefingChallenge = challenge;
  const panel = document.querySelector<HTMLElement>('#challenge-panel');
  if (panel) panel.hidden = false;
  const set = (id: string, text: string) => { const el = document.querySelector(id); if (el) el.textContent = text; };
  set('#challenge-kind', `Level ${challenge.level} · ${challenge.type}`);
  set('#challenge-name', challenge.name);
  set('#challenge-detail', challenge.detail);
  const unit = challenge.type === 'checkpoints' ? 's' : challenge.type === 'speed' ? ' km/h' : challenge.type === 'jump' ? ' m' : ' pts';
  set('#challenge-targets', `Bronze ${challenge.targets[0]}${unit} · Silver ${challenge.targets[1]}${unit} · Gold ${challenge.targets[2]}${unit} · Reward up to ${challenge.reward.toLocaleString()} credits`);
}
function closeBriefing() {
  briefingChallenge = null;
  const panel = document.querySelector<HTMLElement>('#challenge-panel');
  if (panel) panel.hidden = true;
}
function startChallenge(challenge: Challenge) {
  closeBriefing();
  const results = document.querySelector<HTMLElement>('#results-panel');
  if (results) results.hidden = true;
  activeChallenge = challenge;
  challengeTime = 0;
  challengeGate = 0;
  challengeScore = 0;
  driftCombo = 1;
  airTime = 0;
  countdownTimer = 3.2;
  vehicle.reset(challenge.start[0], challenge.start[1], challenge.heading);
  clearRoute();
  const hud = document.querySelector<HTMLElement>('#challenge-hud');
  if (hud) hud.hidden = false;
  updateGateMarker();
}
function updateGateMarker() {
  if (!activeChallenge || activeChallenge.type !== 'checkpoints' || challengeGate >= activeChallenge.gates.length) {
    gateGroup.visible = false;
    return;
  }
  const [x, z] = activeChallenge.gates[challengeGate];
  gateGroup.position.set(x, terrainHeight(x, z), z);
  const prev = challengeGate === 0 ? activeChallenge.start : activeChallenge.gates[challengeGate - 1];
  gateGroup.rotation.y = Math.atan2(x - prev[0], z - prev[1]);
  gateGroup.visible = true;
}
function medalFor(challenge: Challenge, value: number): string {
  const [bronze, silver, gold] = challenge.targets;
  if (challenge.type === 'checkpoints') {
    if (value <= gold) return 'Gold';
    if (value <= silver) return 'Silver';
    if (value <= bronze) return 'Bronze';
    return 'Finished';
  }
  if (value >= gold) return 'Gold';
  if (value >= silver) return 'Silver';
  if (value >= bronze) return 'Bronze';
  return 'Finished';
}
function finishChallenge(value: number) {
  if (!activeChallenge) return;
  const challenge = activeChallenge;
  activeChallenge = null;
  gateGroup.visible = false;
  const hud = document.querySelector<HTMLElement>('#challenge-hud');
  if (hud) hud.hidden = true;
  const medal = medalFor(challenge, value);
  const firstMedal = medal !== 'Finished' && !save.medals[challenge.id];
  const xpGain = medal === 'Gold' ? 350 : medal === 'Silver' ? 200 : medal === 'Bronze' ? 100 : 40;
  const creditGain = Math.round(challenge.reward * (medal === 'Gold' ? 1 : medal === 'Silver' ? 0.7 : medal === 'Bronze' ? 0.45 : 0.15) * (firstMedal ? 1.5 : 1));
  const oldLevel = save.level;
  save.xp += xpGain * (firstMedal ? 2 : 1);
  save.credits += creditGain;
  save.level = levelForXp(save.xp);
  if (medal !== 'Finished') {
    const rank = { Bronze: 1, Silver: 2, Gold: 3 } as Record<string, number>;
    if (!save.medals[challenge.id] || rank[medal] > rank[save.medals[challenge.id]]) save.medals[challenge.id] = medal;
  }
  const previousBest = save.bestTimes[challenge.id];
  if (previousBest === undefined || (challenge.type === 'checkpoints' ? value < previousBest : value > previousBest)) {
    save.bestTimes[challenge.id] = Math.round(value * 10) / 10;
  }
  persist();
  gameAudio.stinger('medal');
  const panel = document.querySelector<HTMLElement>('#results-panel');
  if (panel) panel.hidden = false;
  const title = document.querySelector('#results-title');
  if (title) title.textContent = `${medal} · ${challenge.name}`;
  const detail = document.querySelector('#results-detail');
  const valueText = challenge.type === 'checkpoints' ? formatTime(value) : challenge.type === 'speed' ? `${Math.round(value)} km/h` : challenge.type === 'jump' ? `${value.toFixed(1)} m` : `${Math.round(value).toLocaleString()} pts`;
  if (detail) detail.textContent = `${save.name}: ${valueText}. +${xpGain * (firstMedal ? 2 : 1)} XP, +${creditGain.toLocaleString()} credits.${save.level > oldLevel ? ` Level up! You are level ${save.level}.` : ` Level ${save.level}, ${save.xp} XP.`}`;
  briefingChallenge = challenge;
}
function quitChallenge() {
  activeChallenge = null;
  gateGroup.visible = false;
  const hud = document.querySelector<HTMLElement>('#challenge-hud');
  if (hud) hud.hidden = true;
  showToast('Challenge quit');
}
document.querySelector('#challenge-start')?.addEventListener('click', () => { if (briefingChallenge) startChallenge(briefingChallenge); });
document.querySelector('#challenge-cancel')?.addEventListener('click', closeBriefing);
document.querySelector('#results-close')?.addEventListener('click', () => {
  const panel = document.querySelector<HTMLElement>('#results-panel');
  if (panel) panel.hidden = true;
  briefingChallenge = null;
});
document.querySelector('#results-retry')?.addEventListener('click', () => { if (briefingChallenge) startChallenge(briefingChallenge); });
window.addEventListener('keydown', (event) => {
  if (!gameStarted || mapOpen || garageOpen) return;
  if (event.code === 'KeyE' && !activeChallenge && !briefingChallenge) {
    const challenge = nearestChallenge();
    if (challenge) {
      if (save.level < challenge.level) showToast(`${challenge.name} unlocks at level ${challenge.level}`);
      else openBriefing(challenge);
    }
  }
  if (event.code === 'Escape') {
    if (briefingChallenge && !activeChallenge) closeBriefing();
    else if (activeChallenge) quitChallenge();
  }
});
function updateChallenges(delta: number) {
  // Collectibles + viewpoints.
  if (gameStarted) {
    collectibleMeshes.forEach((mesh, id) => {
      mesh.visible = !save.collectibles.includes(id);
      if (mesh.visible && Math.hypot(vehicle.x - mesh.position.x, vehicle.z - mesh.position.z) < 5) {
        save.collectibles.push(id);
        save.credits += 500;
        save.xp += 40;
        save.level = levelForXp(save.xp);
        persist();
        showToast('Golden flag · +500 credits');
      }
    });
    for (const poi of POIS) {
      if (poi.kind !== 'viewpoint') continue;
      const id = `view-${poi.id}`;
      if (!save.collectibles.includes(id) && Math.hypot(vehicle.x - poi.x, vehicle.z - poi.z) < 16) {
        save.collectibles.push(id);
        save.credits += 300;
        save.xp += 60;
        save.level = levelForXp(save.xp);
        persist();
        showToast(`${poi.name} discovered · +300 credits`);
      }
    }
  }
  const prompt = document.querySelector<HTMLElement>('#prompt-chip');
  challengePromptText = '';
  if (gameStarted && !activeChallenge && !briefingChallenge && !garageOpen && !mapOpen) {
    const challenge = nearestChallenge();
    if (challenge && prompt) {
      challengePromptText = save.level < challenge.level
        ? `${challenge.name} · unlocks level ${challenge.level}`
        : `E · ${challenge.name}${save.medals[challenge.id] ? ` · ${save.medals[challenge.id]}` : ''}`;
      prompt.hidden = false;
      prompt.textContent = challengePromptText;
    }
  }
  if (!activeChallenge) return;
  const countdownEl = document.querySelector<HTMLElement>('#countdown');
  if (countdownTimer > 0) {
    countdownTimer -= delta;
    vehicle.vx = 0;
    vehicle.vz = 0;
    if (countdownEl) {
      countdownEl.hidden = false;
      countdownEl.textContent = countdownTimer > 0.2 ? String(Math.ceil(countdownTimer - 0.2)) : 'GO';
    }
    if (countdownTimer <= 0 && countdownEl) countdownEl.hidden = true;
    return;
  }
  challengeTime += delta;
  const timerEl = document.querySelector('#challenge-timer');
  const statusEl = document.querySelector('#challenge-status');
  const pacenoteEl = document.querySelector('#pacenote');
  const challenge = activeChallenge;
  if (challenge.type === 'checkpoints') {
    const gate = challenge.gates[challengeGate];
    if (timerEl) timerEl.textContent = formatTime(challengeTime);
    if (statusEl) statusEl.textContent = `Gate ${Math.min(challengeGate + 1, challenge.gates.length)}/${challenge.gates.length}`;
    if (gate) {
      const dx = gate[0] - vehicle.x;
      const dz = gate[1] - vehicle.z;
      const dist = Math.hypot(dx, dz);
      const targetHeading = Math.atan2(dx, dz);
      let diff = targetHeading - vehicle.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (pacenoteEl) pacenoteEl.textContent = `${diff > 0.45 ? 'LEFT' : diff < -0.45 ? 'RIGHT' : 'STRAIGHT'} ${Math.round(dist)}m`;
      if (dist < 11) {
        challengeGate++;
        showToast(`Gate ${challengeGate}/${challenge.gates.length}`);
        gameAudio.stinger('gate');
        if (challengeGate >= challenge.gates.length) finishChallenge(challengeTime);
        else updateGateMarker();
      }
    }
  } else if (challenge.type === 'drift') {
    const remaining = Math.max(0, 60 - challengeTime);
    if (vehicle.driftAngle > 0.24 && vehicle.speed > 8) {
      driftCombo = Math.min(5, driftCombo + delta * 0.35);
      challengeScore += vehicle.speed * vehicle.driftAngle * 22 * driftCombo * delta;
    } else {
      driftCombo = Math.max(1, driftCombo - delta * 0.5);
    }
    if (timerEl) timerEl.textContent = formatTime(remaining);
    if (statusEl) statusEl.textContent = `${Math.round(challengeScore).toLocaleString()} pts`;
    if (pacenoteEl) pacenoteEl.textContent = `COMBO x${driftCombo.toFixed(1)}`;
    if (remaining <= 0) finishChallenge(challengeScore);
  } else if (challenge.type === 'speed') {
    challengeScore = Math.max(challengeScore, Math.abs(vehicle.forwardSpeed) * 3.6);
    if (timerEl) timerEl.textContent = formatTime(challengeTime);
    if (statusEl) statusEl.textContent = `Best ${Math.round(challengeScore)} km/h`;
    if (pacenoteEl) pacenoteEl.textContent = 'FLAT OUT';
    const gate = challenge.gates[0];
    if ((gate && Math.hypot(vehicle.x - gate[0], vehicle.z - gate[1]) < 26) || challengeTime > 75) finishChallenge(challengeScore);
  } else if (challenge.type === 'jump') {
    const carY = terrainHeight(vehicle.x, vehicle.z);
    const fallRate = (lastCarY - carY) / Math.max(delta, 0.001);
    if (vehicle.speed > 14 && fallRate > 2.2) {
      airTime += delta;
      challengeScore = Math.max(challengeScore, vehicle.speed * Math.min(airTime, 1.6) * 1.15);
    } else {
      airTime = Math.max(0, airTime - delta * 2);
    }
    lastCarY = carY;
    if (timerEl) timerEl.textContent = formatTime(Math.max(0, 60 - challengeTime));
    if (statusEl) statusEl.textContent = `Best jump ${challengeScore.toFixed(1)} m`;
    if (pacenoteEl) pacenoteEl.textContent = 'SEND IT';
    if (challengeTime > 60) finishChallenge(challengeScore);
  }
}



// ---- Realism loop 1: AO discs, volumetric shafts, chimney smoke, post chain ----
{
  const discGeometry = new THREE.CircleGeometry(1, 20);
  const discMaterial = new THREE.MeshBasicMaterial({ color: 0x30383c, transparent: true, opacity: 0.17, depthWrite: false });
  const discs = new THREE.InstancedMesh(discGeometry, discMaterial, colliders.length);
  const dummy = new THREE.Object3D();
  colliders.forEach((collider, i) => {
    dummy.position.set(collider.x, terrainHeight(collider.x, collider.z) + 0.07, collider.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.setScalar(Math.max(1.4, collider.r * 1.7));
    dummy.updateMatrix();
    discs.setMatrixAt(i, dummy.matrix);
  });
  scene.add(discs);
  // Sun shafts through the pine forest.
  const shaftMaterial = new THREE.MeshBasicMaterial({
    color: 0xffe2ae, transparent: true, opacity: 0.018,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2;
    const radius = 40 + (i % 5) * 38;
    const x = 390 + Math.cos(angle) * radius;
    const z = 170 + Math.sin(angle) * radius;
    const shaft = new THREE.Mesh(new THREE.ConeGeometry(3.2, 34, 12, 1, true), shaftMaterial);
    shaft.position.set(x, terrainHeight(x, z) + 15, z);
    shaft.rotation.z = 0.62;
    shaft.rotation.x = -0.3;
    scene.add(shaft);
  }
}
const SMOKE_COUNT = 240;
const smokePositions = new Float32Array(SMOKE_COUNT * 3);
const smokeLife = new Float32Array(SMOKE_COUNT);
const smokeOrigins: Array<[number, number, number]> = [];
for (let i = 0; i < 18; i++) {
  const angle = (i / 18) * Math.PI * 2;
  const radius = 45 + (i % 4) * 30;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius * 0.78;
  smokeOrigins.push([x, terrainHeight(x, z) + 9.4, z]);
}
smokeOrigins.push([HOME.x + 12.6, terrainHeight(HOME.x, HOME.z) + 9.6, HOME.z + 0.8]);
for (let i = 0; i < SMOKE_COUNT; i++) smokeLife[i] = Math.random();
const smokeGeometry = new THREE.BufferGeometry();
smokeGeometry.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
scene.add(new THREE.Points(smokeGeometry, new THREE.PointsMaterial({
  color: 0xd8dee0, size: 1.15, transparent: true, opacity: 0.34, depthWrite: false,
})));
function updateSmoke(delta: number, elapsed: number) {
  for (let i = 0; i < SMOKE_COUNT; i++) {
    smokeLife[i] += delta * 0.14;
    if (smokeLife[i] > 1) smokeLife[i] -= 1;
    const origin = smokeOrigins[i % smokeOrigins.length];
    const life = smokeLife[i];
    smokePositions[i * 3] = origin[0] + Math.sin(elapsed * 0.7 + i) * life * 2.2 + life * 5.5;
    smokePositions[i * 3 + 1] = origin[1] + life * 13;
    smokePositions[i * 3 + 2] = origin[2] + Math.cos(elapsed * 0.5 + i * 1.3) * life * 1.8;
  }
  (smokeGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
}
// Post chain: GTAO (AO) -> bloom -> motion blur -> colour grade -> output.
const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, quality.pixelRatioCap));
composer.addPass(new RenderPass(scene, camera));
let gtaoPass: { enabled: boolean } | null = null;
if (quality.tier === 'ultra') {
  const gtao = new GTAOPass(scene, camera, window.innerWidth, window.innerHeight);
  gtao.output = GTAOPass.OUTPUT.Default;
  composer.addPass(gtao);
  gtaoPass = gtao;
}
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.32, 0.5, 1.0);
composer.addPass(bloomPass);
const afterimagePass = new AfterimagePass(0.72);
afterimagePass.enabled = false;
composer.addPass(afterimagePass);
const gradePass = new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){
      vec4 col = texture2D(tDiffuse, vUv);
      float luma = dot(col.rgb, vec3(0.299, 0.587, 0.114));
      col.rgb = mix(vec3(luma), col.rgb, 1.09);
      col.rgb += vec3(0.018, 0.008, -0.012) * smoothstep(0.45, 1.0, luma);
      col.rgb += vec3(-0.008, 0.002, 0.016) * (1.0 - smoothstep(0.0, 0.45, luma));
      float vignette = smoothstep(0.92, 0.42, distance(vUv, vec2(0.5)));
      col.rgb *= mix(0.82, 1.0, vignette);
      gl_FragColor = col;
    }`,
});
composer.addPass(gradePass);
composer.addPass(new OutputPass());



// ---- Phases 9-10: cars, mods, audio ----
const gameAudio = new GameAudio();
function currentCarSpec() {
  return CARS.find((car) => car.id === save.currentCar) ?? CARS[0];
}
function currentCarConfig() {
  const spec = currentCarSpec();
  const engine = save.mods?.engine ?? 0;
  const brakes = save.mods?.brakes ?? 0;
  const weight = save.mods?.weight ?? 0;
  return {
    ...spec.config,
    engineAccel: spec.config.engineAccel * (1 + engine * 0.13 + weight * 0.05),
    topSpeed: spec.config.topSpeed * (1 + engine * 0.035),
    brakeDecel: spec.config.brakeDecel * (1 + brakes * 0.14),
    grip: spec.config.grip * (1 + weight * 0.03),
  };
}
function tyreGripMultiplier(surfaceLabel: string) {
  const tyres = save.tyres ?? 'snow';
  if (tyres === 'ice') return surfaceLabel === 'Lake ice' ? 1.55 : 0.92;
  if (tyres === 'studded') return surfaceLabel === 'Lake ice' ? 1.9 : 1.05;
  if (tyres === 'allterrain') return surfaceLabel === 'Deep snow' || surfaceLabel === 'Quarry gravel' ? 1.28 : 0.94;
  return 1;
}
function applyCarVisual() {
  const spec = currentCarSpec();
  car.scale.set(spec.scale[0], spec.scale[1], spec.scale[2]);
  if (!save.carColors[spec.id]) save.carColors[spec.id] = spec.color;
  carModel.paintMaterial.color.set(save.carColors[spec.id]);
}
function renderGarageCars() {
  const panel = document.querySelector('#garage-panel');
  if (!panel) return;
  let container = document.querySelector<HTMLElement>('#garage-cars');
  if (!container) {
    container = document.createElement('div');
    container.id = 'garage-cars';
    panel.appendChild(container);
  }
  const spec = currentCarSpec();
  container.innerHTML = `<h3>Cars · ${save.ownedCars.length}/${save.garageSlots} slots</h3>` +
    CARS.map((car) => {
      const owned = save.ownedCars.includes(car.id);
      const locked = save.level < car.level;
      const barnLocked = car.id === 'barnfind' && !save.collectibles.includes('barn-find');
      const action = save.currentCar === car.id ? 'Driving'
        : owned ? 'Drive'
        : barnLocked ? 'Find it in the forest'
        : locked ? `Level ${car.level}`
        : `Buy ${car.price.toLocaleString()}`;
      return `<div class="car-row"><div><strong>${car.name}</strong><span>${car.detail}</span>` +
        `<span>SPD ${car.stats[0]} · GRP ${car.stats[1]} · DRF ${car.stats[2]} · OFF ${car.stats[3]} · BRK ${car.stats[4]}</span></div>` +
        `<button type="button" data-car="${car.id}" ${save.currentCar === car.id ? 'disabled' : ''}>${action}</button></div>`;
    }).join('') +
    `<h3>Modify ${spec.name}</h3><div class="title-actions">` +
    ['engine', 'brakes', 'weight'].map((mod) => {
      const stage = save.mods?.[mod] ?? 0;
      const cost = 1200 * (stage + 1);
      return `<button type="button" data-mod="${mod}" ${stage >= 3 ? 'disabled' : ''}>${mod} ${stage}/3${stage < 3 ? ` · ${cost}` : ''}</button>`;
    }).join('') +
    `</div><h3>Tyres · ${save.tyres ?? 'snow'}</h3><div class="title-actions">` +
    ['snow', 'ice', 'studded', 'allterrain'].map((tyre) =>
      `<button type="button" data-tyre="${tyre}">${tyre}</button>`).join('') +
    `</div><div class="title-actions"><button type="button" data-expand="1">Expand garage · 10,000</button>` +
    `<button type="button" data-mute="1">${gameAudio.muted ? 'Unmute' : 'Mute'} audio</button></div>`;
  container.querySelectorAll<HTMLButtonElement>('[data-car]').forEach((button) => {
    button.addEventListener('click', () => {
      const car = CARS.find((c) => c.id === button.dataset.car);
      if (!car) return;
      if (!save.ownedCars.includes(car.id)) {
        if (save.level < car.level) { showToast(`Unlocks at level ${car.level}`); return; }
        if (car.id === 'barnfind' && !save.collectibles.includes('barn-find')) { showToast('Find the forest cabin first'); return; }
        if (save.ownedCars.length >= save.garageSlots) { showToast('Garage full. Expand it first'); return; }
        if (save.credits < car.price) { showToast('Not enough credits'); return; }
        save.credits -= car.price;
        save.ownedCars.push(car.id);
        showToast(`${car.name} delivered to your garage`);
      }
      save.currentCar = car.id;
      applyCarVisual();
      applySaveToWorld();
      renderGarageCars();
      persist();
      gameAudio.stinger('click');
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-mod]').forEach((button) => {
    button.addEventListener('click', () => {
      const mod = button.dataset.mod as string;
      const stage = save.mods?.[mod] ?? 0;
      const cost = 1200 * (stage + 1);
      if (stage >= 3 || save.credits < cost) { showToast('Cannot fit that mod'); return; }
      save.credits -= cost;
      save.mods = { ...(save.mods ?? {}), [mod]: stage + 1 };
      applySaveToWorld();
      renderGarageCars();
      persist(true);
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-tyre]').forEach((button) => {
    button.addEventListener('click', () => {
      save.tyres = button.dataset.tyre as string;
      renderGarageCars();
      persist(true);
    });
  });
  container.querySelector<HTMLButtonElement>('[data-expand]')?.addEventListener('click', () => {
    if (save.garageSlots >= 6 || save.credits < 10000) { showToast('Cannot expand garage'); return; }
    save.credits -= 10000;
    save.garageSlots = save.garageSlots === 2 ? 4 : 6;
    applySaveToWorld();
    renderGarageCars();
    persist(true);
  });
  container.querySelector<HTMLButtonElement>('[data-mute]')?.addEventListener('click', () => {
    gameAudio.muted = !gameAudio.muted;
    renderGarageCars();
  });
}
// Barn-find cabin in the forest.
{
  const cabin = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(8, 4.2, 7), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 1 }));
  walls.position.y = 2.1;
  const roof = new THREE.Mesh(pitchedRoof(9.2, 2.6, 8.2), new THREE.MeshStandardMaterial({ map: roofTexture(), roughness: 1 }));
  roof.position.y = 4.2;
  const light = new THREE.PointLight(0xffbe78, 120, 26, 1.9);
  light.position.set(0, 2.6, -4.5);
  cabin.add(walls, roof, light);
  cabin.position.set(470, terrainHeight(470, 80), 80);
  cabin.rotation.y = 0.6;
  scene.add(cabin);
  colliders.push({ x: 470, z: 80, r: 6 });
}


const clock = new THREE.Clock();
let accumulator = 0;
let frames = 0;
let fpsTimer = 0;
const cameraTarget = new THREE.Vector3();
const desiredCamera = new THREE.Vector3();

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.pixelRatioCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);

function animate() {
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  const controls = input.read();
  const surface = surfaceAt(vehicle.x, vehicle.z);

  if (!mapOpen && gameStarted && !garageOpen && !briefingChallenge) accumulator += delta;
  const fixedStep = 1 / 120;
  while (accumulator >= fixedStep) {
    vehicle.step(controls, fixedStep, currentCarConfig(), surface.grip * tyreGripMultiplier(surface.label));
    const grad = terrainGradient(vehicle.x, vehicle.z);
    vehicle.vx -= grad.gx * 5.4 * fixedStep;
    vehicle.vz -= grad.gz * 5.4 * fixedStep;
    if (surface.label === 'Deep snow') {
      vehicle.vx *= Math.exp(-0.32 * fixedStep);
      vehicle.vz *= Math.exp(-0.32 * fixedStep);
    }
    collide();
    accumulator -= fixedStep;
  }

  const carY = terrainHeight(vehicle.x, vehicle.z);
  car.position.set(vehicle.x, carY, vehicle.z);
  contactShadow.position.set(vehicle.x, carY + 0.06, vehicle.z);
  contactShadow.rotation.z = -vehicle.heading;
  car.rotation.y = vehicle.heading;
  const hFront = terrainHeight(vehicle.x + Math.sin(vehicle.heading) * 2.2, vehicle.z + Math.cos(vehicle.heading) * 2.2);
  const hBack = terrainHeight(vehicle.x - Math.sin(vehicle.heading) * 2.2, vehicle.z - Math.cos(vehicle.heading) * 2.2);
  const hRight = terrainHeight(vehicle.x + Math.cos(vehicle.heading) * 1.1, vehicle.z - Math.sin(vehicle.heading) * 1.1);
  const hLeft = terrainHeight(vehicle.x - Math.cos(vehicle.heading) * 1.1, vehicle.z + Math.sin(vehicle.heading) * 1.1);
  carBody.rotation.x = THREE.MathUtils.clamp(Math.atan2(hBack - hFront, 4.4), -0.16, 0.16) + THREE.MathUtils.clamp((controls.throttle - controls.brake) * -0.018, -0.035, 0.035);
  carBody.rotation.z = THREE.MathUtils.clamp(Math.atan2(hRight - hLeft, 2.2), -0.14, 0.14) + THREE.MathUtils.clamp(-vehicle.lateralSpeed * 0.012, -0.11, 0.11);
  for (const wheel of wheels) {
    wheel.pivot.rotation.y = wheel.front ? -vehicle.visualSteerAngle : 0;
    wheel.spin.rotation.x = vehicle.wheelSpin;
    const wx = vehicle.x + Math.cos(vehicle.heading) * wheel.x + Math.sin(vehicle.heading) * wheel.z;
    const wz = vehicle.z - Math.sin(vehicle.heading) * wheel.x + Math.cos(vehicle.heading) * wheel.z;
    const groundY = terrainHeight(wx, wz) - carY;
    wheel.pivot.position.y = 0.52 + THREE.MathUtils.clamp(groundY, -0.07, 0.1);
  }
  carBody.position.y = Math.sin(elapsed * 17) * Math.min(0.03, vehicle.speed * 0.0009) * (surface.label === 'Deep snow' ? 1.7 : 1);
  carModel.brakeLightMaterial.emissiveIntensity = controls.brake > 0 && vehicle.forwardSpeed > 0.4 ? 3.4 : 0.9;
  carModel.reverseLightMaterial.emissiveIntensity = vehicle.forwardSpeed < -0.4 ? 2.6 : 0.15;

  const fx = Math.sin(vehicle.heading);
  const fz = Math.cos(vehicle.heading);
  desiredCamera.set(vehicle.x - fx * 9.2, carY + 3.1, vehicle.z - fz * 9.2);
  camera.position.lerp(desiredCamera, 1 - Math.exp(-4.2 * delta));
  cameraTarget.set(vehicle.x + fx * 6.5, carY + 1.35, vehicle.z + fz * 6.5);
  camera.lookAt(cameraTarget);
  const targetFov = 56 + Math.min(1, vehicle.speed / 49) * 9;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, delta * 3);
    camera.updateProjectionMatrix();
  }
  sun.position.set(vehicle.x - 90, carY + 130, vehicle.z - 60);
  sun.target.position.set(vehicle.x, carY, vehicle.z);


  if (Math.random() < 0.55) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const ex = vehicle.x + Math.cos(vehicle.heading) * side * 0.68 - fx * 2.7;
    const ez = vehicle.z - Math.sin(vehicle.heading) * side * 0.68 - fz * 2.7;
    spawnSpray(ex, ez, -fx * (1.2 + controls.throttle * 2.4), -fz * (1.2 + controls.throttle * 2.4), 0.32);
  }
  // Spray from rear wheels when sliding, launching, or in deep snow.
  const sprayStrength = Math.min(1.6,
    Math.abs(vehicle.lateralSpeed) * 0.14 +
    (controls.throttle > 0 && vehicle.speed < 18 ? 0.55 : 0) +
    (surface.label === 'Deep snow' ? vehicle.speed * 0.035 : 0));
  if (vehicle.speed > 3 && sprayStrength > 0.18) {
    const count = Math.min(10, Math.round(sprayStrength * 7));
    for (let n = 0; n < count; n++) {
      const side = n % 2 === 0 ? -1 : 1;
      const wx = vehicle.x + Math.cos(vehicle.heading) * side * 1.02 - fx * 1.55;
      const wz = vehicle.z - Math.sin(vehicle.heading) * side * 1.02 - fz * 1.55;
      spawnSpray(wx, wz, -vehicle.vx * 0.34, -vehicle.vz * 0.34, sprayStrength);
    }
  }
  for (let i = 0; i < SPRAY_COUNT; i++) {
    if (sprayLife[i] <= 0) continue;
    sprayLife[i] -= delta;
    sprayVelocities[i * 3 + 1] -= 9.8 * delta;
    sprayPositions[i * 3] += sprayVelocities[i * 3] * delta;
    sprayPositions[i * 3 + 1] += sprayVelocities[i * 3 + 1] * delta;
    sprayPositions[i * 3 + 2] += sprayVelocities[i * 3 + 2] * delta;
    if (sprayLife[i] <= 0 || sprayPositions[i * 3 + 1] < 0) sprayPositions[i * 3 + 1] = -100;
  }
  (sprayGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

  if (Math.hypot(vehicle.x - lastTrackX, vehicle.z - lastTrackZ) > 0.62 && vehicle.speed > 1.5) {
    lastTrackX = vehicle.x;
    lastTrackZ = vehicle.z;
    for (const side of [-1, 1]) {
      trackDummy.position.set(
        vehicle.x + Math.cos(vehicle.heading) * side * 1.02 - fx * 1.55,
        terrainHeight(vehicle.x, vehicle.z) + 0.17,
        vehicle.z - Math.sin(vehicle.heading) * side * 1.02 - fz * 1.55,
      );
      trackDummy.rotation.set(-Math.PI / 2, vehicle.heading, 0);
      trackDummy.updateMatrix();
      tracks.setMatrixAt(trackCursor, trackDummy.matrix);
      trackCursor = (trackCursor + 1) % TRACK_COUNT;
    }
    tracks.instanceMatrix.needsUpdate = true;
  }

  const positions = snowGeometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < quality.particles; i++) {
    let y = positions.getY(i) - delta * (5 + (i % 7));
    if (y < 0) y = 95;
    positions.setY(i, y);
    positions.setX(i, positions.getX(i) + Math.sin(elapsed * 0.9 + i * 0.37) * delta * 2.1);
  }
  positions.needsUpdate = true;
  snowfallPosition(elapsed);

  if (speedValue) speedValue.textContent = String(Math.round(Math.abs(vehicle.forwardSpeed) * 3.6));
  if (driftBadge) {
    driftBadge.textContent = vehicle.driftAngle > 0.28 && vehicle.speed > 8
      ? `Drift · ${surface.label}`
      : surface.label;
  }
  flagMeshes.forEach((flag, i) => { flag.rotation.y = Math.sin(elapsed * 2.4 + i) * 0.28; });
  if (gameStarted && !save.collectibles.includes('barn-find') && Math.hypot(vehicle.x - 470, vehicle.z - 80) < 18) {
    save.collectibles.push('barn-find');
    save.xp += 500;
    save.level = levelForXp(save.xp);
    persist();
    showToast("Barn find discovered · restore it in your garage");
    gameAudio.stinger('medal');
  }
  gameAudio.update(Math.abs(vehicle.forwardSpeed) * 3.6, controls.throttle, vehicle.driftAngle > 0.28 && vehicle.speed > 8);
  updateHome(delta);
  updateChallenges(delta);
  updateZoneToast();
  updateRouteProgress(delta);
  drawMinimap();
  if (mapOpen) drawFullMap();
  afterimagePass.enabled = quality.tier === 'ultra' && vehicle.speed > 24;
  if (afterimagePass.enabled) {
    afterimagePass.uniforms['damp'].value = 0.58 + Math.min(0.3, vehicle.speed / 160);
  }
  updateSmoke(delta, elapsed);
  composer.render();

  if (controls.throttle > 0 || vehicle.speed > 4) {
    document.querySelector('#title-card')?.classList.add('hidden');
  }
  frames++;
  fpsTimer += delta;
  if (fpsTimer >= 0.5 && fpsBadge) {
    const fps = Math.round(frames / fpsTimer);
    fpsBadge.textContent = `${fps} fps`;
    frames = 0;
    fpsTimer = 0;
    if (fps < 42 && renderer.getPixelRatio() > 0.9) {
      const nextRatio = Math.max(0.85, renderer.getPixelRatio() - 0.22);
      renderer.setPixelRatio(nextRatio);
      composer.setPixelRatio(nextRatio);
      composer.setSize(window.innerWidth, window.innerHeight);
    }
  }
  requestAnimationFrame(animate);
}

const snowfallPoints = scene.children.find((o) => o instanceof THREE.Points && o.geometry === snowGeometry) as THREE.Points | undefined;
function snowfallPosition(_elapsed: number) {
  if (snowfallPoints) snowfallPoints.position.set(vehicle.x, terrainHeight(vehicle.x, vehicle.z), vehicle.z);
}

camera.position.set(vehicle.x - Math.sin(vehicle.heading) * 10.6, terrainHeight(vehicle.x, vehicle.z) + 4.4, vehicle.z - Math.cos(vehicle.heading) * 10.6);
requestAnimationFrame(() => {
  animate();
  window.setTimeout(() => loader?.classList.add('done'), 350);
});
