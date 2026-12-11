import { BlockDef, CheckpointDef, CoinDef, EnemyDef, HazardDef, LevelDef, PlatformDef } from './types';

function makeCoinArc(prefix: string, startX: number, peakY: number, count: number, spacing = 1.35): CoinDef[] {
  const coins: CoinDef[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const arc = Math.sin(t * Math.PI) * 1.45;
    coins.push({
      id: `${prefix}_c_${i}`,
      x: startX + i * spacing,
      y: peakY - 1.2 + arc,
    });
  }
  return coins;
}

function makeCoinRow(prefix: string, startX: number, y: number, count: number, spacing = 1.3): CoinDef[] {
  const coins: CoinDef[] = [];
  for (let i = 0; i < count; i++) {
    coins.push({
      id: `${prefix}_r_${i}`,
      x: startX + i * spacing,
      y,
    });
  }
  return coins;
}

export const LEVELS: LevelDef[] = [
  // WORLD 1: GREEN GRASS WORLD
  {
    index: 0,
    name: 'Verdant Meadows',
    subtitle: 'Green Grass World',
    theme: 'grass',
    length: 128,
    fallLimitY: -10,
    spawnX: 3,
    spawnY: 0,
    goalX: 120,
    goalY: 0,
    skyTop: '#38bdf8',
    skyBottom: '#bae6fd',
    fogColor: '#bae6fd',
    accentColor: '#22c55e',
    platforms: [
      { id: 'w1_g1', x: 7, y: 0, width: 22, height: 6, kind: 'ground' }, // -4..18 safe wide opener
      { id: 'w1_b1', x: 22, y: 0, width: 7, height: 1, kind: 'bridge' }, // 18.5..25.5 wooden bridge over stream
      { id: 'w1_g2', x: 35, y: 0, width: 18, height: 6, kind: 'ground' }, // 26..44
      { id: 'w1_f1', x: 32, y: 2.5, width: 4.5, height: 0.8, kind: 'floating' },
      { id: 'w1_f2', x: 39, y: 4.8, width: 4.5, height: 0.8, kind: 'floating' },
      { id: 'w1_f3', x: 48, y: 2.2, width: 4.5, height: 0.8, kind: 'floating' },
      { id: 'w1_m1', x: 55, y: 2.6, width: 4.2, height: 0.8, kind: 'moving', moveAxis: 'x', moveRange: 3.5, moveSpeed: 1.4, movePhase: 0 },
      { id: 'w1_g3', x: 69, y: 0, width: 18, height: 6, kind: 'ground' }, // 60..78 Checkpoint
      { id: 'w1_pad1', x: 74, y: 0.35, width: 2.2, height: 0.5, kind: 'bouncy' },
      { id: 'w1_f4', x: 77, y: 5.0, width: 4.5, height: 0.8, kind: 'floating' },
      { id: 'w1_f5', x: 83, y: 2.4, width: 4.5, height: 0.8, kind: 'floating' },
      { id: 'w1_b2', x: 91, y: 2.0, width: 7, height: 1, kind: 'bridge' },
      { id: 'w1_g4', x: 109, y: 0, width: 26, height: 6, kind: 'ground' }, // 96..122
      { id: 'w1_step1', x: 104, y: 1.5, width: 3.2, height: 1.5, kind: 'floating' },
      { id: 'w1_step2', x: 108, y: 3.0, width: 3.2, height: 3.0, kind: 'floating' },
    ],
    blocks: [
      { id: 'w1_blk1', x: 10, y: 3.4, kind: 'mystery', reward: 'coin' },
      { id: 'w1_blk2', x: 11.4, y: 3.4, kind: 'brick', reward: 'coin' },
      { id: 'w1_blk3', x: 12.8, y: 3.4, kind: 'mystery', reward: 'multi_coin' },
      { id: 'w1_blk4', x: 37, y: 3.6, kind: 'mystery', reward: 'heart' },
      { id: 'w1_blk5', x: 66, y: 3.5, kind: 'mystery', reward: 'coin' },
      { id: 'w1_blk6', x: 67.4, y: 3.5, kind: 'brick', reward: 'coin' },
      { id: 'w1_blk7', x: 99, y: 3.6, kind: 'mystery', reward: 'multi_coin' },
    ],
    coins: [
      ...makeCoinRow('w1_r1', 6.5, 1.1, 3),
      ...makeCoinArc('w1_a1', 19.5, 2.5, 4),
      ...makeCoinRow('w1_r2', 30.8, 3.6, 3),
      { id: 'w1_gem1', x: 39, y: 6.2, isGem: true }, // Hidden high platform gem 1
      ...makeCoinArc('w1_a2', 46.5, 4.2, 3),
      ...makeCoinRow('w1_r3', 53.5, 4.0, 3),
      { id: 'w1_gem2', x: 77, y: 6.5, isGem: true }, // Bouncy pad secret gem 2
      ...makeCoinRow('w1_r4', 89, 3.2, 4),
      ...makeCoinArc('w1_a3', 105, 5.2, 4),
      { id: 'w1_gem3', x: 110, y: 6.5, isGem: true }, // Secret upper step gem 3
    ],
    enemies: [
      { id: 'w1_e1', x: 14, y: 0, kind: 'patrol', minX: 9, maxX: 17, speed: 2.2 },
      { id: 'w1_e2', x: 34, y: 0, kind: 'patrol', minX: 28, maxX: 41, speed: 2.7 },
      { id: 'w1_e3', x: 70, y: 0, kind: 'hopper', minX: 65, maxX: 73, speed: 2.4 },
      { id: 'w1_e4', x: 85, y: 5.5, kind: 'flyer', minX: 80, maxX: 89, speed: 2.5, baseY: 5.2 },
      { id: 'w1_e5', x: 100, y: 0, kind: 'patrol', minX: 96, maxX: 103, speed: 3.0 },
    ],
    checkpoints: [{ id: 'w1_cp1', x: 62, y: 0 }],
    hazards: [{ id: 'w1_h1', x: 40.5, y: 0, width: 1.4, kind: 'spikes' }],
  },

  // WORLD 2: FOREST WORLD
  {
    index: 1,
    name: 'Whispering Woods',
    subtitle: 'Enchanted Forest World',
    theme: 'forest',
    length: 136,
    fallLimitY: -10,
    spawnX: 3,
    spawnY: 0,
    goalX: 128,
    goalY: 0,
    skyTop: '#0f766e',
    skyBottom: '#a7f3d0',
    fogColor: '#99f6e4',
    accentColor: '#10b981',
    platforms: [
      { id: 'w2_g1', x: 7, y: 0, width: 20, height: 6, kind: 'ground' }, // -3..17
      { id: 'w2_f1', x: 19, y: 1.8, width: 4.5, height: 0.9, kind: 'floating' },
      { id: 'w2_b1', x: 27, y: 1.5, width: 8, height: 1, kind: 'bridge' }, // Log bridge
      { id: 'w2_g2', x: 40, y: 0, width: 16, height: 6, kind: 'ground' }, // 32..48
      { id: 'w2_pad1', x: 36, y: 0.35, width: 2.2, height: 0.5, kind: 'bouncy' },
      { id: 'w2_f2', x: 41, y: 4.8, width: 5, height: 0.8, kind: 'floating' },
      { id: 'w2_m1', x: 53, y: 2.4, width: 4.2, height: 0.8, kind: 'moving', moveAxis: 'y', moveRange: 2.2, moveSpeed: 1.6, movePhase: 0 },
      { id: 'w2_f3', x: 60, y: 3.8, width: 4.6, height: 0.8, kind: 'floating' },
      { id: 'w2_g3', x: 72, y: 0, width: 18, height: 6, kind: 'ground' }, // 63..81 Checkpoint
      { id: 'w2_b2', x: 85, y: 1.4, width: 7.5, height: 1, kind: 'bridge' },
      { id: 'w2_m2', x: 94, y: 2.6, width: 4.2, height: 0.8, kind: 'moving', moveAxis: 'x', moveRange: 3.4, moveSpeed: 1.7, movePhase: 1.2 },
      { id: 'w2_f4', x: 102, y: 4.2, width: 4.5, height: 0.8, kind: 'floating' },
      { id: 'w2_f5', x: 109, y: 6.2, width: 4.2, height: 0.8, kind: 'floating' },
      { id: 'w2_g4', x: 117.5, y: 0, width: 27, height: 6, kind: 'ground' }, // 104..131
    ],
    blocks: [
      { id: 'w2_blk1', x: 9, y: 3.5, kind: 'mystery', reward: 'coin' },
      { id: 'w2_blk2', x: 10.4, y: 3.5, kind: 'mystery', reward: 'multi_coin' },
      { id: 'w2_blk3', x: 43, y: 3.4, kind: 'brick', reward: 'coin' },
      { id: 'w2_blk4', x: 69, y: 3.6, kind: 'mystery', reward: 'heart' },
      { id: 'w2_blk5', x: 75, y: 3.6, kind: 'brick', reward: 'coin' },
      { id: 'w2_blk6', x: 114, y: 3.5, kind: 'mystery', reward: 'multi_coin' },
    ],
    coins: [
      ...makeCoinRow('w2_r1', 6, 1.1, 3),
      ...makeCoinArc('w2_a1', 25, 3.3, 4),
      { id: 'w2_gem1', x: 41, y: 6.4, isGem: true },
      ...makeCoinRow('w2_r2', 58.5, 4.9, 3),
      ...makeCoinRow('w2_r3', 71, 1.1, 4),
      { id: 'w2_gem2', x: 85, y: 3.5, isGem: true },
      ...makeCoinArc('w2_a2', 99, 5.4, 3),
      { id: 'w2_gem3', x: 109, y: 7.7, isGem: true },
      ...makeCoinRow('w2_r4', 117, 1.2, 4),
    ],
    enemies: [
      { id: 'w2_e1', x: 13, y: 0, kind: 'hopper', minX: 9, maxX: 16, speed: 2.6 },
      { id: 'w2_e2', x: 44, y: 0, kind: 'patrol', minX: 39, maxX: 47, speed: 3.0 },
      { id: 'w2_e3', x: 56, y: 5.5, kind: 'flyer', minX: 51, maxX: 62, speed: 2.6, baseY: 5.4 },
      { id: 'w2_e4', x: 74, y: 0, kind: 'charger', minX: 68, maxX: 80, speed: 4.2 },
      { id: 'w2_e5', x: 112, y: 0, kind: 'hopper', minX: 107, maxX: 118, speed: 2.8 },
    ],
    checkpoints: [{ id: 'w2_cp1', x: 66, y: 0 }],
    hazards: [
      { id: 'w2_h1', x: 33.5, y: 0, width: 1.5, kind: 'spikes' },
      { id: 'w2_h2', x: 77, y: 0, width: 1.6, kind: 'spikes' },
    ],
  },

  // WORLD 3: DESERT WORLD
  {
    index: 2,
    name: 'Sunstone Dunes',
    subtitle: 'Golden Desert World',
    theme: 'desert',
    length: 142,
    fallLimitY: -10,
    spawnX: 3,
    spawnY: 0,
    goalX: 134,
    goalY: 0,
    skyTop: '#0284c7',
    skyBottom: '#fde68a',
    fogColor: '#fde68a',
    accentColor: '#f59e0b',
    platforms: [
      { id: 'w3_g1', x: 7, y: 0, width: 20, height: 6, kind: 'ground' }, // -3..17
      { id: 'w3_f1', x: 20, y: 2.0, width: 4.2, height: 0.8, kind: 'floating' },
      { id: 'w3_m1', x: 27, y: 2.6, width: 4.2, height: 0.8, kind: 'moving', moveAxis: 'x', moveRange: 3.6, moveSpeed: 1.8, movePhase: 0 },
      { id: 'w3_g2', x: 40, y: 0, width: 17, height: 6, kind: 'ground' }, // 31.5..48.5
      { id: 'w3_f2', x: 37, y: 2.4, width: 4.5, height: 0.8, kind: 'floating' },
      { id: 'w3_f3', x: 44, y: 4.6, width: 4.2, height: 0.8, kind: 'floating' },
      { id: 'w3_b1', x: 54, y: 1.4, width: 7.5, height: 1, kind: 'bridge' }, // Sandstone bridge
      { id: 'w3_pad1', x: 59, y: 2.25, width: 2.2, height: 0.5, kind: 'bouncy' },
      { id: 'w3_g3', x: 72, y: 0, width: 18, height: 6, kind: 'ground' }, // 63..81 Checkpoint
      { id: 'w3_m2', x: 85, y: 2.5, width: 4.0, height: 0.8, kind: 'moving', moveAxis: 'y', moveRange: 2.4, moveSpeed: 1.8, movePhase: 0.7 },
      { id: 'w3_f4', x: 92, y: 4.2, width: 4.4, height: 0.8, kind: 'floating' },
      { id: 'w3_m3', x: 99, y: 3.2, width: 4.0, height: 0.8, kind: 'moving', moveAxis: 'x', moveRange: 3.2, moveSpeed: 1.9, movePhase: 2.1 },
      { id: 'w3_b2', x: 108, y: 1.5, width: 6.5, height: 1, kind: 'bridge' },
      { id: 'w3_g4', x: 123, y: 0, width: 25, height: 6, kind: 'ground' }, // 110.5..135.5
      { id: 'w3_pad2', x: 114, y: 0.35, width: 2.2, height: 0.5, kind: 'bouncy' },
      { id: 'w3_f5', x: 117, y: 4.6, width: 4.5, height: 0.8, kind: 'floating' },
    ],
    blocks: [
      { id: 'w3_blk1', x: 10, y: 3.4, kind: 'mystery', reward: 'multi_coin' },
      { id: 'w3_blk2', x: 11.4, y: 3.4, kind: 'brick', reward: 'coin' },
      { id: 'w3_blk3', x: 40, y: 5.8, kind: 'mystery', reward: 'heart' },
      { id: 'w3_blk4', x: 69, y: 3.5, kind: 'mystery', reward: 'coin' },
      { id: 'w3_blk5', x: 76, y: 3.5, kind: 'mystery', reward: 'heart' },
      { id: 'w3_blk6', x: 121, y: 3.5, kind: 'brick', reward: 'coin' },
    ],
    coins: [
      ...makeCoinRow('w3_r1', 6.5, 1.1, 3),
      ...makeCoinArc('w3_a1', 25, 4.4, 4),
      { id: 'w3_gem1', x: 44, y: 6.1, isGem: true },
      ...makeCoinArc('w3_a2', 59, 6.2, 4),
      ...makeCoinRow('w3_r2', 71, 1.1, 3),
      { id: 'w3_gem2', x: 92, y: 5.8, isGem: true },
      ...makeCoinRow('w3_r3', 106.5, 2.7, 3),
      { id: 'w3_gem3', x: 117, y: 6.1, isGem: true },
      ...makeCoinRow('w3_r4', 124, 1.1, 4),
    ],
    enemies: [
      { id: 'w3_e1', x: 14, y: 0, kind: 'charger', minX: 9, maxX: 16.5, speed: 4.4 },
      { id: 'w3_e2', x: 41, y: 0, kind: 'patrol', minX: 34, maxX: 47, speed: 3.2 },
      { id: 'w3_e3', x: 56, y: 5.0, kind: 'flyer', minX: 50, maxX: 62, speed: 2.9, baseY: 4.8 },
      { id: 'w3_e4', x: 74, y: 0, kind: 'hopper', minX: 69, maxX: 79, speed: 3.0 },
      { id: 'w3_e5', x: 119, y: 0, kind: 'charger', minX: 116, maxX: 126, speed: 4.8 },
    ],
    checkpoints: [{ id: 'w3_cp1', x: 66, y: 0 }],
    hazards: [
      { id: 'w3_h1', x: 35, y: 0, width: 1.5, kind: 'spikes' },
      { id: 'w3_h2', x: 73, y: 0, width: 1.6, kind: 'spikes' },
      { id: 'w3_h3', x: 126, y: 0, width: 1.5, kind: 'spikes' },
    ],
  },

  // WORLD 4: SNOW WORLD
  {
    index: 3,
    name: 'Frostpeak Ridge',
    subtitle: 'Alpine Snow World',
    theme: 'snow',
    length: 146,
    fallLimitY: -10,
    spawnX: 3,
    spawnY: 0,
    goalX: 138,
    goalY: 0,
    skyTop: '#1d4ed8',
    skyBottom: '#e0f2fe',
    fogColor: '#e0f2fe',
    accentColor: '#38bdf8',
    platforms: [
      { id: 'w4_g1', x: 7, y: 0, width: 20, height: 6, kind: 'ground', iceFriction: true },
      { id: 'w4_f1', x: 20, y: 2.2, width: 4.2, height: 0.8, kind: 'floating', iceFriction: true },
      { id: 'w4_b1', x: 28, y: 2.0, width: 8, height: 1, kind: 'bridge' }, // Suspended alpine bridge
      { id: 'w4_g2', x: 42, y: 0, width: 17, height: 6, kind: 'ground', iceFriction: true },
      { id: 'w4_pad1', x: 37, y: 0.35, width: 2.2, height: 0.5, kind: 'bouncy' },
      { id: 'w4_f2', x: 42, y: 5.0, width: 4.5, height: 0.8, kind: 'floating', iceFriction: true },
      { id: 'w4_m1', x: 54, y: 2.8, width: 4.0, height: 0.8, kind: 'moving', moveAxis: 'y', moveRange: 2.5, moveSpeed: 1.9, movePhase: 0 },
      { id: 'w4_m2', x: 61, y: 3.4, width: 4.0, height: 0.8, kind: 'moving', moveAxis: 'x', moveRange: 3.0, moveSpeed: 1.8, movePhase: 1.1 },
      { id: 'w4_g3', x: 74, y: 0, width: 18, height: 6, kind: 'ground', iceFriction: true }, // Checkpoint
      { id: 'w4_f3', x: 85, y: 2.3, width: 4.2, height: 0.8, kind: 'floating', iceFriction: true },
      { id: 'w4_f4', x: 92, y: 4.4, width: 4.2, height: 0.8, kind: 'floating', iceFriction: true },
      { id: 'w4_b2', x: 101, y: 2.4, width: 7.5, height: 1, kind: 'bridge' },
      { id: 'w4_m3', x: 111, y: 3.2, width: 4.0, height: 0.8, kind: 'moving', moveAxis: 'x', moveRange: 3.5, moveSpeed: 2.0, movePhase: 0.5 },
      { id: 'w4_f5', x: 118, y: 5.2, width: 4.0, height: 0.8, kind: 'floating', iceFriction: true },
      { id: 'w4_g4', x: 127, y: 0, width: 25, height: 6, kind: 'ground', iceFriction: true },
    ],
    blocks: [
      { id: 'w4_blk1', x: 10, y: 3.5, kind: 'mystery', reward: 'coin' },
      { id: 'w4_blk2', x: 11.4, y: 3.5, kind: 'mystery', reward: 'multi_coin' },
      { id: 'w4_blk3', x: 45, y: 3.5, kind: 'mystery', reward: 'heart' },
      { id: 'w4_blk4', x: 71, y: 3.6, kind: 'brick', reward: 'coin' },
      { id: 'w4_blk5', x: 77, y: 3.6, kind: 'mystery', reward: 'heart' },
      { id: 'w4_blk6', x: 123, y: 3.5, kind: 'mystery', reward: 'multi_coin' },
    ],
    coins: [
      ...makeCoinRow('w4_r1', 6.5, 1.1, 3),
      ...makeCoinRow('w4_r2', 26, 3.2, 4),
      { id: 'w4_gem1', x: 42, y: 6.5, isGem: true },
      ...makeCoinArc('w4_a1', 53, 5.2, 4),
      { id: 'w4_gem2', x: 92, y: 5.9, isGem: true },
      ...makeCoinRow('w4_r3', 99, 3.6, 4),
      { id: 'w4_gem3', x: 118, y: 6.7, isGem: true },
      ...makeCoinRow('w4_r4', 128, 1.1, 4),
    ],
    enemies: [
      { id: 'w4_e1', x: 13, y: 0, kind: 'patrol', minX: 9, maxX: 16.5, speed: 3.1 },
      { id: 'w4_e2', x: 44, y: 0, kind: 'charger', minX: 39, maxX: 49, speed: 4.8 },
      { id: 'w4_e3', x: 64, y: 5.8, kind: 'flyer', minX: 56, maxX: 68, speed: 3.0, baseY: 5.8 },
      { id: 'w4_e4', x: 76, y: 0, kind: 'hopper', minX: 70, maxX: 81, speed: 3.2 },
      { id: 'w4_e5', x: 122, y: 0, kind: 'charger', minX: 116, maxX: 130, speed: 5.0 },
    ],
    checkpoints: [{ id: 'w4_cp1', x: 68, y: 0 }],
    hazards: [
      { id: 'w4_h1', x: 40, y: 0, width: 1.5, kind: 'spikes' },
      { id: 'w4_h2', x: 79, y: 0, width: 1.6, kind: 'spikes' },
    ],
  },

  // WORLD 5: LAVA WORLD
  {
    index: 4,
    name: 'Ember Caldera',
    subtitle: 'Volcanic Lava World',
    theme: 'lava',
    length: 152,
    fallLimitY: -8,
    spawnX: 3,
    spawnY: 0,
    goalX: 144,
    goalY: 0,
    skyTop: '#450a0a',
    skyBottom: '#ea580c',
    fogColor: '#7c2d12',
    accentColor: '#f97316',
    platforms: [
      { id: 'w5_g1', x: 7, y: 0, width: 20, height: 6, kind: 'ground' },
      { id: 'w5_m1', x: 21, y: 2.0, width: 4.0, height: 0.8, kind: 'moving', moveAxis: 'x', moveRange: 3.2, moveSpeed: 2.0, movePhase: 0 },
      { id: 'w5_b1', x: 30, y: 1.8, width: 7.5, height: 1, kind: 'bridge' }, // Basalt bridge
      { id: 'w5_g2', x: 43, y: 0, width: 16, height: 6, kind: 'ground' },
      { id: 'w5_pad1', x: 39, y: 0.35, width: 2.2, height: 0.5, kind: 'bouncy' },
      { id: 'w5_f1', x: 44, y: 5.2, width: 4.4, height: 0.8, kind: 'floating' },
      { id: 'w5_m2', x: 55, y: 2.5, width: 3.8, height: 0.8, kind: 'moving', moveAxis: 'y', moveRange: 2.6, moveSpeed: 2.1, movePhase: 0.5 },
      { id: 'w5_f2', x: 62, y: 3.6, width: 4.2, height: 0.8, kind: 'floating' },
      { id: 'w5_g3', x: 74, y: 0, width: 18, height: 6, kind: 'ground' }, // Checkpoint
      { id: 'w5_m3', x: 86, y: 2.4, width: 3.8, height: 0.8, kind: 'moving', moveAxis: 'x', moveRange: 3.5, moveSpeed: 2.2, movePhase: 0 },
      { id: 'w5_f3', x: 94, y: 4.0, width: 4.2, height: 0.8, kind: 'floating' },
      { id: 'w5_f4', x: 101, y: 6.2, width: 4.0, height: 0.8, kind: 'floating' },
      { id: 'w5_b2', x: 109, y: 2.0, width: 8.0, height: 1, kind: 'bridge' },
      { id: 'w5_m4', x: 119, y: 3.0, width: 3.8, height: 0.8, kind: 'moving', moveAxis: 'y', moveRange: 2.5, moveSpeed: 2.2, movePhase: 1.4 },
      { id: 'w5_g4', x: 133, y: 0, width: 26, height: 6, kind: 'ground' },
    ],
    blocks: [
      { id: 'w5_blk1', x: 10, y: 3.5, kind: 'mystery', reward: 'multi_coin' },
      { id: 'w5_blk2', x: 11.4, y: 3.5, kind: 'mystery', reward: 'heart' },
      { id: 'w5_blk3', x: 47, y: 3.5, kind: 'brick', reward: 'coin' },
      { id: 'w5_blk4', x: 71, y: 3.6, kind: 'mystery', reward: 'heart' },
      { id: 'w5_blk5', x: 78, y: 3.6, kind: 'mystery', reward: 'multi_coin' },
      { id: 'w5_blk6', x: 127, y: 3.5, kind: 'mystery', reward: 'heart' },
    ],
    coins: [
      ...makeCoinRow('w5_r1', 6.5, 1.1, 3),
      ...makeCoinArc('w5_a1', 28, 3.3, 4),
      { id: 'w5_gem1', x: 44, y: 6.7, isGem: true },
      ...makeCoinArc('w5_a2', 55, 5.4, 4),
      { id: 'w5_gem2', x: 101, y: 7.7, isGem: true },
      ...makeCoinRow('w5_r2', 107, 3.2, 4),
      { id: 'w5_gem3', x: 119, y: 6.5, isGem: true },
      ...makeCoinRow('w5_r3', 132, 1.1, 4),
    ],
    enemies: [
      { id: 'w5_e1', x: 14, y: 0, kind: 'charger', minX: 9, maxX: 16.5, speed: 5.0 },
      { id: 'w5_e2', x: 44, y: 0, kind: 'hopper', minX: 37, maxX: 49, speed: 3.4 },
      { id: 'w5_e3', x: 58, y: 5.6, kind: 'flyer', minX: 52, maxX: 65, speed: 3.2, baseY: 5.6 },
      { id: 'w5_e4', x: 75, y: 0, kind: 'charger', minX: 70, maxX: 81, speed: 5.2 },
      { id: 'w5_e5', x: 112, y: 4.5, kind: 'flyer', minX: 106, maxX: 117, speed: 3.3, baseY: 4.5 },
      { id: 'w5_e6', x: 129, y: 0, kind: 'patrol', minX: 123, maxX: 136, speed: 3.8 },
    ],
    checkpoints: [{ id: 'w5_cp1', x: 68, y: 0 }],
    hazards: [
      { id: 'w5_h1', x: 36, y: 0, width: 1.5, kind: 'lava_jet' },
      { id: 'w5_h2', x: 73, y: 0, width: 1.6, kind: 'lava_jet' },
      { id: 'w5_h3', x: 125, y: 0, width: 1.6, kind: 'lava_jet' },
    ],
  },
];
