import * as THREE from 'three';
import { WorldTheme } from './types';

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
) {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic hash & smooth 2D value noise for seamless tileable procedural textures
function hash2(ix: number, iy: number, period: number, seed: number): number {
  const wx = ((ix % period) + period) % period;
  const wy = ((iy % period) + period) % period;
  let n = wx * 374761393 + wy * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function tileableNoise(u: number, v: number, freq: number, seed: number): number {
  const x = u * freq;
  const y = v * freq;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = hash2(ix, iy, freq, seed);
  const n10 = hash2(ix + 1, iy, freq, seed);
  const n01 = hash2(ix, iy + 1, freq, seed);
  const n11 = hash2(ix + 1, iy + 1, freq, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function tileableFbm(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let i = 0; i < octaves; i++) {
    sum += tileableNoise(u, v, freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function heightFieldToNormalMap(
  heights: Float32Array,
  size: number,
  strength: number,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const hL = heights[y * size + xm];
      const hR = heights[y * size + xp];
      const hD = heights[ym * size + x];
      const hU = heights[yp * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(8, 12, 22, 0.62)');
  grad.addColorStop(0.52, 'rgba(8, 12, 22, 0.28)');
  grad.addColorStop(1, 'rgba(8, 12, 22, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBlockTexture(kind: 'mystery' | 'brick', anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size);

  if (kind === 'mystery') {
    // Rich brushed metallic gold gradient
    const bgGrad = ctx.createLinearGradient(0, 0, size, size);
    bgGrad.addColorStop(0, '#fbbf24');
    bgGrad.addColorStop(0.5, '#f59e0b');
    bgGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle brushed metal micro-lines
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < size; y += 4) {
      ctx.fillRect(0, y, size, 1.5);
    }

    // Beveled outer bronze frame
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 28;
    ctx.strokeRect(14, 14, size - 28, size - 28);
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 5;
    ctx.strokeRect(30, 30, size - 60, size - 60);

    // Metallic bolted rivets
    for (const [rx, ry] of [
      [54, 54],
      [size - 54, 54],
      [54, size - 54],
      [size - 54, size - 54],
    ]) {
      const rGrad = ctx.createRadialGradient(rx - 4, ry - 4, 2, rx, ry, 16);
      rGrad.addColorStop(0, '#fef3c7');
      rGrad.addColorStop(0.55, '#92400e');
      rGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.arc(rx, ry, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Embossed question mark
    ctx.font = 'bold 290px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#451a03';
    ctx.fillText('?', size / 2 + 10, size / 2 + 16);
    ctx.fillStyle = '#fef9c3';
    ctx.fillText('?', size / 2, size / 2 + 4);
  } else {
    // Realistic weathered masonry terracotta/sandstone brick
    const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
    baseGrad.addColorStop(0, '#b45309');
    baseGrad.addColorStop(1, '#92400e');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    const rows = 4;
    const rowH = size / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = r % 2 === 0 ? 0 : size / 4;
      for (let c = -1; c < 3; c++) {
        const bx = c * (size / 2) + offset;
        const shade = ((r * 7 + c * 13) & 3) * 8;
        ctx.fillStyle = `rgb(${168 + shade}, ${74 + Math.floor(shade * 0.5)}, ${22})`;
        ctx.fillRect(bx + 6, y + 6, size / 2 - 12, rowH - 12);

        // Top highlight bevel & bottom shadow bevel
        ctx.fillStyle = 'rgba(255, 224, 178, 0.24)';
        ctx.fillRect(bx + 6, y + 6, size / 2 - 12, 8);
        ctx.fillStyle = 'rgba(40, 14, 4, 0.35)';
        ctx.fillRect(bx + 6, y + rowH - 14, size / 2 - 12, 8);
      }
      // Recessed mortar line
      ctx.fillStyle = '#451a03';
      ctx.fillRect(0, y, size, 10);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, true, anisotropy);
}

export function createWoodTextures(
  tintHex: number,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): { map: THREE.CanvasTexture; normalMap: THREE.DataTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCanvas, cCtx] = makeCanvas(size);
  const [rCanvas, rCtx] = makeCanvas(size);
  const heights = new Float32Array(size * size);

  const base = new THREE.Color(tintHex);
  const br = Math.round(base.r * 255);
  const bg = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  const cImg = cCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = tileableFbm(u, v, 4, 3, 71) * 0.25;
      const grain = Math.sin((v * 18 + warp * 10) * Math.PI * 2) * 0.5 + 0.5;
      const fine = tileableNoise(u, v, 24, 19) * 0.22;
      const plankEdge = Math.min(Math.abs(((v * 4) % 1) - 0.5) * 2, 1);
      const seam = plankEdge > 0.92 ? -0.35 : 0;

      const h = Math.max(0, Math.min(1, grain * 0.55 + fine + seam));
      heights[y * size + x] = h;

      const shade = 0.68 + h * 0.42;
      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.min(255, Math.round(br * shade));
      cImg.data[idx + 1] = Math.min(255, Math.round(bg * shade));
      cImg.data[idx + 2] = Math.min(255, Math.round(bb * shade));
      cImg.data[idx + 3] = 255;

      const rVal = Math.round((0.88 - h * 0.26) * 255);
      rImg.data[idx] = rVal;
      rImg.data[idx + 1] = rVal;
      rImg.data[idx + 2] = rVal;
      rImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: configureTexture(new THREE.CanvasTexture(cCanvas), true, anisotropy, repeatX, repeatY),
    normalMap: heightFieldToNormalMap(heights, size, 2.4, anisotropy, repeatX, repeatY),
    roughnessMap: configureTexture(new THREE.CanvasTexture(rCanvas), false, anisotropy, repeatX, repeatY),
  };
}

export function createStoneTextures(
  tintHex: number,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): { map: THREE.CanvasTexture; normalMap: THREE.DataTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 256;
  const [cCanvas, cCtx] = makeCanvas(size);
  const [rCanvas, rCtx] = makeCanvas(size);
  const heights = new Float32Array(size * size);

  const base = new THREE.Color(tintHex);
  const br = Math.round(base.r * 255);
  const bg = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  const cImg = cCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = tileableFbm(u, v, 6, 4, 211);
      const micro = tileableNoise(u, v, 32, 88);

      // Subtle chiseled block joints
      const row = Math.floor(v * 4);
      const shift = (row % 2) * 0.5;
      const fx = ((u * 2 + shift) % 1 + 1) % 1;
      const fy = (v * 4) % 1;
      const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
      const seam = edge < 0.05 ? -0.35 * (1 - edge / 0.05) : 0;

      const h = Math.max(0, Math.min(1, macro * 0.65 + micro * 0.25 + seam));
      heights[y * size + x] = h;

      const shade = 0.68 + h * 0.44;
      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.min(255, Math.round(br * shade));
      cImg.data[idx + 1] = Math.min(255, Math.round(bg * shade));
      cImg.data[idx + 2] = Math.min(255, Math.round(bb * shade));
      cImg.data[idx + 3] = 255;

      const rVal = Math.round((0.86 - h * 0.28) * 255);
      rImg.data[idx] = rVal;
      rImg.data[idx + 1] = rVal;
      rImg.data[idx + 2] = rVal;
      rImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: configureTexture(new THREE.CanvasTexture(cCanvas), true, anisotropy, repeatX, repeatY),
    normalMap: heightFieldToNormalMap(heights, size, 3.0, anisotropy, repeatX, repeatY),
    roughnessMap: configureTexture(new THREE.CanvasTexture(rCanvas), false, anisotropy, repeatX, repeatY),
  };
}

export interface GroundPBRTextures {
  topMap: THREE.CanvasTexture;
  topNormalMap: THREE.DataTexture;
  topRoughnessMap: THREE.CanvasTexture;
  sideMap: THREE.CanvasTexture;
  sideNormalMap: THREE.DataTexture;
  lavaEmissiveMap?: THREE.CanvasTexture;
}

export function createGroundTextures(theme: WorldTheme, anisotropy: number): GroundPBRTextures {
  const size = 256;
  const [topCanvas, topCtx] = makeCanvas(size);
  const [roughCanvas, roughCtx] = makeCanvas(size);
  const [sideCanvas, sideCtx] = makeCanvas(size);
  const topHeights = new Float32Array(size * size);
  const sideHeights = new Float32Array(size * size);

  const palettes: Record<
    WorldTheme,
    {
      topA: [number, number, number];
      topB: [number, number, number];
      dirtA: [number, number, number];
      dirtB: [number, number, number];
      roughMin: number;
      roughMax: number;
    }
  > = {
    grass: {
      topA: [42, 162, 68],
      topB: [94, 198, 76],
      dirtA: [122, 82, 48],
      dirtB: [88, 56, 34],
      roughMin: 0.7,
      roughMax: 0.94,
    },
    forest: {
      topA: [26, 108, 62],
      topB: [58, 134, 72],
      dirtA: [82, 58, 44],
      dirtB: [52, 38, 30],
      roughMin: 0.72,
      roughMax: 0.95,
    },
    desert: {
      topA: [232, 178, 86],
      topB: [212, 136, 54],
      dirtA: [204, 128, 58],
      dirtB: [158, 84, 34],
      roughMin: 0.65,
      roughMax: 0.92,
    },
    snow: {
      topA: [236, 246, 255],
      topB: [192, 224, 248],
      dirtA: [96, 114, 138],
      dirtB: [62, 76, 98],
      roughMin: 0.25,
      roughMax: 0.62,
    },
    lava: {
      topA: [42, 44, 52],
      topB: [24, 24, 30],
      dirtA: [36, 36, 44],
      dirtB: [18, 18, 24],
      roughMin: 0.55,
      roughMax: 0.92,
    },
  };

  const p = palettes[theme];
  const topImg = topCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const sideImg = sideCtx.createImageData(size, size);

  let emissiveCanvas: HTMLCanvasElement | undefined;
  let emissiveImg: ImageData | undefined;
  if (theme === 'lava') {
    const [eC, eCtx] = makeCanvas(size);
    emissiveCanvas = eC;
    emissiveImg = eCtx.createImageData(size, size);
  }

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const fbm = tileableFbm(u, v, 6, 4, 101);
      const detail = tileableNoise(u, v, 28, 203);
      let h = fbm * 0.72 + detail * 0.28;

      if (theme === 'desert') {
        // Wind-blown sand ripples
        const ripple = Math.sin((u * 10 + fbm * 2.4) * Math.PI * 2) * 0.5 + 0.5;
        h = ripple * 0.52 + fbm * 0.38 + detail * 0.1;
      } else if (theme === 'lava') {
        // Sharp basalt crack ridges
        const crack = Math.abs(tileableFbm(u, v, 5, 3, 509) - 0.5) * 2;
        h = Math.min(1, crack * 1.35 + detail * 0.15);
      }

      topHeights[y * size + x] = h;
      const idx = (y * size + x) * 4;

      let r = Math.round(p.topA[0] + (p.topB[0] - p.topA[0]) * h);
      let g = Math.round(p.topA[1] + (p.topB[1] - p.topA[1]) * h);
      let b = Math.round(p.topA[2] + (p.topB[2] - p.topA[2]) * h);

      if (theme === 'lava' && emissiveImg) {
        const crackGlow = Math.max(0, 1 - h * 4.5);
        if (crackGlow > 0.05) {
          r = Math.min(255, Math.round(r + crackGlow * 235));
          g = Math.min(255, Math.round(g + crackGlow * 120));
          b = Math.min(255, Math.round(b + crackGlow * 25));
        }
        emissiveImg.data[idx] = Math.round(crackGlow * 255);
        emissiveImg.data[idx + 1] = Math.round(crackGlow * crackGlow * 145);
        emissiveImg.data[idx + 2] = Math.round(crackGlow * 20);
        emissiveImg.data[idx + 3] = 255;
      }

      topImg.data[idx] = r;
      topImg.data[idx + 1] = g;
      topImg.data[idx + 2] = b;
      topImg.data[idx + 3] = 255;

      const rNorm = p.roughMax - h * (p.roughMax - p.roughMin);
      const rByte = Math.round(rNorm * 255);
      roughImg.data[idx] = rByte;
      roughImg.data[idx + 1] = rByte;
      roughImg.data[idx + 2] = rByte;
      roughImg.data[idx + 3] = 255;

      // Side cliff strata texture with realistic top cap lip
      const strata = Math.sin((v * 7 + fbm * 1.4) * Math.PI * 2) * 0.5 + 0.5;
      const cliffH = Math.max(0, Math.min(1, strata * 0.45 + fbm * 0.4 + detail * 0.15));
      sideHeights[y * size + x] = cliffH;

      const lipCutoff = 0.13 + fbm * 0.06;
      if (v < lipCutoff) {
        sideImg.data[idx] = r;
        sideImg.data[idx + 1] = g;
        sideImg.data[idx + 2] = b;
      } else {
        sideImg.data[idx] = Math.round(p.dirtA[0] + (p.dirtB[0] - p.dirtA[0]) * cliffH);
        sideImg.data[idx + 1] = Math.round(p.dirtA[1] + (p.dirtB[1] - p.dirtA[1]) * cliffH);
        sideImg.data[idx + 2] = Math.round(p.dirtA[2] + (p.dirtB[2] - p.dirtA[2]) * cliffH);
      }
      sideImg.data[idx + 3] = 255;
    }
  }

  topCtx.putImageData(topImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  sideCtx.putImageData(sideImg, 0, 0);

  let lavaEmissiveMap: THREE.CanvasTexture | undefined;
  if (emissiveCanvas && emissiveImg) {
    emissiveCanvas.getContext('2d')!.putImageData(emissiveImg, 0, 0);
    lavaEmissiveMap = configureTexture(new THREE.CanvasTexture(emissiveCanvas), true, anisotropy, 2, 1);
  }

  return {
    topMap: configureTexture(new THREE.CanvasTexture(topCanvas), true, anisotropy, 2, 1),
    topNormalMap: heightFieldToNormalMap(topHeights, size, 2.8, anisotropy, 2, 1),
    topRoughnessMap: configureTexture(new THREE.CanvasTexture(roughCanvas), false, anisotropy, 2, 1),
    sideMap: configureTexture(new THREE.CanvasTexture(sideCanvas), true, anisotropy, 2, 1),
    sideNormalMap: heightFieldToNormalMap(sideHeights, size, 3.4, anisotropy, 2, 1),
    lavaEmissiveMap,
  };
}
