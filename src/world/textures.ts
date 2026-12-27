import * as THREE from 'three';

// Procedural PBR-ish texture sets generated on canvas: albedo + bump
// (normal detail) + roughness variation, no external downloads.
function makeTexture(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void, repeat: number) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

let seed = 7;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

function speckle(ctx: CanvasRenderingContext2D, size: number, count: number, colors: string[], maxR: number) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.globalAlpha = 0.12 + rand() * 0.5;
    const r = 0.5 + rand() * maxR;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function snowTextures() {
  const map = makeTexture(512, (ctx, size) => {
    ctx.fillStyle = '#f2efe8';
    ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, 2600, ['#ffffff', '#e4e9ea', '#d7dee2', '#eef0ea'], 2.4);
    speckle(ctx, size, 260, ['#ffffff'], 0.8); // sparkle grains
  }, 110);
  const bump = makeTexture(512, (ctx, size) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, 3200, ['#9a9a9a', '#666666', '#b5b5b5', '#757575'], 3.2);
  }, 110);
  bump.colorSpace = THREE.NoColorSpace;
  return { map, bump };
}

export function roadTextures() {
  const map = makeTexture(512, (ctx, size) => {
    ctx.fillStyle = '#d8d2c2';
    ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, 2200, ['#c9c1ad', '#e6e0d0', '#b7ae99', '#f0ead9'], 2.6);
    // Tyre-polished darker bands.
    for (const x of [0.28, 0.72]) {
      const grad = ctx.createLinearGradient(size * (x - 0.09), 0, size * (x + 0.09), 0);
      grad.addColorStop(0, 'rgba(120,112,96,0)');
      grad.addColorStop(0.5, 'rgba(120,112,96,0.34)');
      grad.addColorStop(1, 'rgba(120,112,96,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(size * (x - 0.09), 0, size * 0.18, size);
    }
  }, 1);
  const bump = makeTexture(512, (ctx, size) => {
    ctx.fillStyle = '#7d7d7d';
    ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, 2600, ['#9c9c9c', '#5f5f5f', '#8a8a8a'], 3);
  }, 1);
  bump.colorSpace = THREE.NoColorSpace;
  return { map, bump };
}

export function iceTexture() {
  return makeTexture(512, (ctx, size) => {
    ctx.fillStyle = '#bcd6dc';
    ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, 900, ['#d9e9ec', '#a8c6cf', '#eef5f6'], 5);
    ctx.strokeStyle = 'rgba(240,248,250,0.75)';
    for (let i = 0; i < 46; i++) {
      ctx.lineWidth = 0.6 + rand() * 1.6;
      ctx.beginPath();
      let x = rand() * size;
      let y = rand() * size;
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (rand() - 0.5) * 130;
        y += (rand() - 0.5) * 130;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    speckle(ctx, size, 380, ['#ffffff', '#e8f1f2'], 3.4); // snow patches
  }, 7);
}

export function woodTexture() {
  return makeTexture(256, (ctx, size) => {
    ctx.fillStyle = '#5d4632';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = rand() > 0.5 ? '#654e38' : '#54402c';
      ctx.fillRect(0, y, size, 30);
      ctx.fillStyle = 'rgba(30,20,12,0.85)';
      ctx.fillRect(0, y + 30, size, 2);
      for (let i = 0; i < 26; i++) {
        ctx.strokeStyle = `rgba(40,28,17,${0.15 + rand() * 0.3})`;
        ctx.lineWidth = 1;
        const gy = y + rand() * 30;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(size * 0.3, gy + rand() * 4 - 2, size * 0.7, gy + rand() * 4 - 2, size, gy);
        ctx.stroke();
      }
    }
  }, 2);
}

export function roofTexture() {
  return makeTexture(256, (ctx, size) => {
    ctx.fillStyle = '#4a423c';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 28) {
      for (let x = 0; x < size; x += 42) {
        ctx.fillStyle = rand() > 0.5 ? '#554b43' : '#423a34';
        ctx.fillRect(x + ((y / 28) % 2) * 21 - 21, y, 40, 26);
      }
    }
    speckle(ctx, size, 500, ['#f4f1ea', '#e6e9e7'], 4); // snow dusting
  }, 3);
}

// True normal map from a height canvas via Sobel, plus roughness canvas.
export function normalFromHeight(size: number, heightAt: (x: number, y: number) => number, strength: number, repeat: number) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const image = ctx.createImageData(size, size);
  const wrap = (v: number) => ((v % size) + size) % size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (heightAt(wrap(x + 1), y) - heightAt(wrap(x - 1), y)) * strength;
      const dy = (heightAt(x, wrap(y + 1)) - heightAt(x, wrap(y - 1))) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      image.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      image.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      image.data[i + 2] = (1 / len) * 255;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 8;
  return texture;
}

function noiseHeight(seedOffset: number, scale: number) {
  return (x: number, y: number) => {
    const a = Math.sin((x + seedOffset) * scale) * Math.cos((y - seedOffset) * scale * 0.83);
    const b = Math.sin((x * 0.37 + y * 0.61 + seedOffset) * scale * 2.7);
    const c = Math.sin((x - y + seedOffset * 2) * scale * 6.1);
    return a * 0.55 + b * 0.3 + c * 0.15;
  };
}

export function snowNormal() {
  return normalFromHeight(256, noiseHeight(13, 0.055), 1.15, 110);
}
export function roadNormal() {
  return normalFromHeight(256, noiseHeight(41, 0.09), 1.5, 1);
}
export function roughnessCanvas(base: number, variation: number, repeat: number, bands = false) {
  return makeTexture(256, (ctx, size) => {
    const grey = Math.round(base * 255);
    ctx.fillStyle = `rgb(${grey},${grey},${grey})`;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2200; i++) {
      const v = Math.round((base + (rand() - 0.5) * variation) * 255);
      ctx.fillStyle = `rgba(${v},${v},${v},0.55)`;
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, 1 + rand() * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (bands) {
      for (const x of [0.28, 0.72]) {
        const grad = ctx.createLinearGradient(size * (x - 0.1), 0, size * (x + 0.1), 0);
        grad.addColorStop(0, 'rgba(90,90,90,0)');
        grad.addColorStop(0.5, 'rgba(90,90,90,0.75)');
        grad.addColorStop(1, 'rgba(90,90,90,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(size * (x - 0.1), 0, size * 0.2, size);
      }
    }
  }, repeat);
}
