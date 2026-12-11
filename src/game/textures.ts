import * as THREE from 'three';
import { WorldTheme } from './types';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(tex: THREE.CanvasTexture, isColor: boolean, anisotropy: number, repeatX = 1, repeatY = 1) {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createBoyFaceTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  // Warm medium-tan skin base matching reference photos
  ctx.fillStyle = '#cb8e65';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle facial warmth & cheek blush
  const cheekGradL = ctx.createRadialGradient(175, 290, 8, 175, 290, 62);
  cheekGradL.addColorStop(0, 'rgba(195, 105, 76, 0.25)');
  cheekGradL.addColorStop(1, 'rgba(195, 105, 76, 0)');
  ctx.fillStyle = cheekGradL;
  ctx.fillRect(100, 220, 150, 140);

  const cheekGradR = ctx.createRadialGradient(337, 290, 8, 337, 290, 62);
  cheekGradR.addColorStop(0, 'rgba(195, 105, 76, 0.25)');
  cheekGradR.addColorStop(1, 'rgba(195, 105, 76, 0)');
  ctx.fillStyle = cheekGradR;
  ctx.fillRect(262, 220, 150, 140);

  // Hairline fringe at top of UV face
  ctx.fillStyle = '#111216';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(512, 130);
  ctx.quadraticCurveTo(410, 150, 355, 125);
  ctx.quadraticCurveTo(300, 158, 256, 128);
  ctx.quadraticCurveTo(210, 156, 155, 126);
  ctx.quadraticCurveTo(95, 148, 0, 130);
  ctx.closePath();
  ctx.fill();

  // Eyebrows (dark, natural arch)
  ctx.strokeStyle = '#181414';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(148, 214);
  ctx.quadraticCurveTo(185, 198, 220, 210);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(292, 210);
  ctx.quadraticCurveTo(327, 198, 364, 214);
  ctx.stroke();

  // Eyes (positioned around center-front UV)
  const drawEye = (cx: number, cy: number) => {
    // Upper eyelid shadow
    ctx.fillStyle = '#9a603e';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 3, 30, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sclera
    ctx.fillStyle = '#faf8f5';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark brown iris
    ctx.fillStyle = '#241712';
    ctx.beginPath();
    ctx.arc(cx, cy, 13.5, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#090707';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();

    // Catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 4, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash line
    ctx.strokeStyle = '#141010';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 26, 16, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  };

  drawEye(188, 246);
  drawEye(324, 246);

  // Subtle nose bridge highlight & nostrils
  ctx.fillStyle = '#b4744e';
  ctx.beginPath();
  ctx.ellipse(256, 304, 15, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8b5133';
  ctx.beginPath();
  ctx.arc(247, 307, 3.5, 0, Math.PI * 2);
  ctx.arc(265, 307, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Gentle confident smile matching Image 1 & 3
  ctx.strokeStyle = '#8d4c3b';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(216, 356);
  ctx.quadraticCurveTo(256, 375, 296, 356);
  ctx.stroke();

  // Lower lip tint
  ctx.fillStyle = 'rgba(182, 102, 86, 0.45)';
  ctx.beginPath();
  ctx.ellipse(256, 369, 26, 7, 0, 0, Math.PI);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createSweatshirtTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#16181d';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle cotton weave
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 256, 1);
  }

  // Stylized monochrome chest graphic inspired by Image 1
  ctx.save();
  ctx.translate(128, 108);
  ctx.fillStyle = '#d1d5db';
  ctx.beginPath();
  ctx.moveTo(-42, -16);
  ctx.lineTo(-8, -26);
  ctx.lineTo(14, -4);
  ctx.lineTo(-22, 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#6b7280';
  ctx.beginPath();
  ctx.moveTo(8, -14);
  ctx.lineTo(44, -8);
  ctx.lineTo(24, 14);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-18, -6, 14, 0.2, Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, true, anisotropy);
}

export function createHeatherGreyTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, 256, 256);

  // Deterministic marled fleece flecks
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(75,85,99,0.22)';
    ctx.fillRect(x, y, 3, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, true, anisotropy, 2, 2);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 15, 25, 0.58)');
  grad.addColorStop(0.55, 'rgba(10, 15, 25, 0.24)');
  grad.addColorStop(1, 'rgba(10, 15, 25, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBlockTexture(kind: 'mystery' | 'brick', anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  if (kind === 'mystery') {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 242, 242);

    // Corner rivets
    ctx.fillStyle = '#78350f';
    for (const [rx, ry] of [
      [26, 26],
      [230, 26],
      [26, 230],
      [230, 230],
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Question mark
    ctx.fillStyle = '#451a03';
    ctx.font = 'bold 150px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 134, 140);

    ctx.fillStyle = '#fef3c7';
    ctx.fillText('?', 128, 134);
  } else {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 8;
    for (let row = 0; row < 4; row++) {
      const y = row * 64;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      const offset = row % 2 === 0 ? 0 : 64;
      for (let col = offset; col < 256; col += 128) {
        ctx.beginPath();
        ctx.moveTo(col, y);
        ctx.lineTo(col, y + 64);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, true, anisotropy);
}

export function createGroundTextures(
  theme: WorldTheme,
  anisotropy: number
): { topMap: THREE.CanvasTexture; sideMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const palette: Record<WorldTheme, { top: string; topAccent: string; dirt: string; dirtDark: string }> = {
    grass: { top: '#22c55e', topAccent: '#16a34a', dirt: '#8b5a2b', dirtDark: '#6b4226' },
    forest: { top: '#15803d', topAccent: '#14532d', dirt: '#5c4033', dirtDark: '#3e2723' },
    desert: { top: '#fbbf24', topAccent: '#f59e0b', dirt: '#d97706', dirtDark: '#b45309' },
    snow: { top: '#f0f9ff', topAccent: '#bae6fd', dirt: '#64748b', dirtDark: '#475569' },
    lava: { top: '#334155', topAccent: '#f97316', dirt: '#1e293b', dirtDark: '#0f172a' },
  };
  const p = palette[theme];

  // Top surface texture
  const [topCanvas, tCtx] = makeCanvas(256);
  tCtx.fillStyle = p.top;
  tCtx.fillRect(0, 0, 256, 256);
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    tCtx.fillStyle = p.topAccent;
    tCtx.globalAlpha = 0.35;
    tCtx.fillRect(rand() * 256, rand() * 256, 6 + rand() * 10, 4 + rand() * 8);
  }
  tCtx.globalAlpha = 1;
  if (theme === 'lava') {
    // Glowing volcanic cracks
    tCtx.strokeStyle = '#fb923c';
    tCtx.lineWidth = 4;
    tCtx.beginPath();
    tCtx.moveTo(0, 64);
    tCtx.lineTo(90, 92);
    tCtx.lineTo(170, 52);
    tCtx.lineTo(256, 86);
    tCtx.stroke();
  }
  const topMap = configureTexture(new THREE.CanvasTexture(topCanvas), true, anisotropy, 2, 1);

  // Side masonry / earth strata texture
  const [sideCanvas, sCtx] = makeCanvas(256);
  sCtx.fillStyle = p.dirt;
  sCtx.fillRect(0, 0, 256, 256);
  for (let y = 36; y < 256; y += 44) {
    sCtx.fillStyle = p.dirtDark;
    sCtx.fillRect(0, y, 256, 6);
  }
  // Top lip overhang
  sCtx.fillStyle = p.top;
  sCtx.fillRect(0, 0, 256, 36);
  sCtx.fillStyle = p.topAccent;
  for (let x = 0; x < 256; x += 32) {
    sCtx.beginPath();
    sCtx.arc(x + 16, 36, 16, 0, Math.PI);
    sCtx.fill();
  }
  const sideMap = configureTexture(new THREE.CanvasTexture(sideCanvas), true, anisotropy, 2, 1);

  // Grayscale bump map
  const [bumpCanvas, bCtx] = makeCanvas(256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    const v = Math.floor(100 + rand() * 70);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(rand() * 256, rand() * 256, 8, 6);
  }
  const bumpMap = configureTexture(new THREE.CanvasTexture(bumpCanvas), false, anisotropy, 2, 1);

  return { topMap, sideMap, bumpMap };
}
