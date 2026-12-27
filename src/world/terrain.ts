// Analytic valley heightfield. Same function drives the mesh, the car,
// road ribbons and props, so nothing can fall through the world.

function hash(ix: number, iz: number): number {
  let h = ix * 374761393 + iz * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

function fbm(x: number, z: number): number {
  return (
    valueNoise(x, z) * 0.55 +
    valueNoise(x * 2.1 + 13.7, z * 2.1 + 7.3) * 0.3 +
    valueNoise(x * 4.3 + 31.1, z * 4.3 + 17.9) * 0.15
  );
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function blend(current: number, target: number, amount: number): number {
  return current + (target - current) * amount;
}

export const LAKE = { x: -370, z: 60, rx: 215, rz: 260 };
export const QUARRY = { x: -390, z: -360, r: 150 };
export const VILLAGE = { x: 0, z: 0, r: 190 };
export const FOREST = { x: 390, z: 170, r: 235 };

export function terrainHeight(x: number, z: number): number {
  const radius = Math.hypot(x, z);

  // Rolling snowfields.
  let height = (fbm(x / 150, z / 150) - 0.5) * 26 + (fbm(x / 46 + 9, z / 46 + 3) - 0.5) * 5;

  // North mountain massif: the pass climbs into this.
  height += smoothstep(-210, -560, z) * 92;
  // East forest shoulder.
  height += smoothstep(190, 520, x) * 26;
  // South meadow stays gentle for the speed straight.
  height = blend(height, (fbm(x / 180, z / 180) - 0.5) * 8, smoothstep(300, 440, z) * 0.75);

  // Village plateau.
  const villageDist = Math.hypot(x - VILLAGE.x, z - VILLAGE.z);
  height = blend(height, 0, 1 - smoothstep(185, 290, villageDist));

  // Frozen lake basin, flat ice at -4.
  const lakeDist = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  height = blend(height, -4, 1 - smoothstep(0.82, 1.18, lakeDist));

  // Quarry bowl with terraces.
  const quarryDist = Math.hypot(x - QUARRY.x, z - QUARRY.z);
  if (quarryDist < QUARRY.r * 1.25) {
    const bowlTarget = 10 - 30 * (1 - smoothstep(0, QUARRY.r, quarryDist));
    const terraced = Math.round(bowlTarget / 5) * 5;
    height = blend(height, terraced, (1 - smoothstep(QUARRY.r * 0.92, QUARRY.r * 1.22, quarryDist)) * 0.96);
  }

  // Mountain boundary follows the square valley edge: natural walls.
  const edge = Math.max(Math.abs(x), Math.abs(z));
  height += smoothstep(505, 615, edge) * 175;
  height += smoothstep(440, 615, edge) * (fbm(x / 90 + 4, z / 90 + 8) - 0.5) * 70;
  void radius;

  return height;
}

export function terrainGradient(x: number, z: number): { gx: number; gz: number } {
  const e = 2.2;
  return {
    gx: (terrainHeight(x + e, z) - terrainHeight(x - e, z)) / (2 * e),
    gz: (terrainHeight(x, z + e) - terrainHeight(x, z - e)) / (2 * e),
  };
}
