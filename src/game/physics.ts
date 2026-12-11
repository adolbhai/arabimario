import { BlockDef, CheckpointDef, CoinDef, EnemyDef, HazardDef, InputState, LevelDef, PlatformDef } from './types';

export const PLAYER_HALF_W = 0.36;
export const PLAYER_HEIGHT = 1.68;
export const GRAVITY = -31.5;
export const JUMP_VELOCITY = 13.8;
export const BOUNCE_VELOCITY = 18.6;
export const MAX_RUN_SPEED = 8.4;
export const GROUND_ACCEL = 48;
export const GROUND_DECEL = 42;
export const ICE_ACCEL = 20;
export const ICE_DECEL = 8.5;
export const AIR_ACCEL = 32;
export const AIR_DECEL = 10;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.12;
export const MAX_FALL_SPEED = -22;

export interface RuntimePlatform {
  def: PlatformDef;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
}

export interface RuntimeBlock {
  def: BlockDef;
  hit: boolean;
  remainingCoins: number;
  bumpOffset: number;
}

export interface RuntimeCoin {
  def: CoinDef;
  collected: boolean;
}

export interface RuntimeEnemy {
  def: EnemyDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  alive: boolean;
  koTimer: number;
  phase: number;
  telegraphTimer: number;
}

export interface RuntimeCheckpoint {
  def: CheckpointDef;
  activated: boolean;
}

export interface SimEvent {
  type:
    | 'jump'
    | 'land'
    | 'bounce'
    | 'coin'
    | 'gem'
    | 'block_bump'
    | 'heart'
    | 'stomp'
    | 'hurt'
    | 'checkpoint'
    | 'victory'
    | 'gameover';
  x: number;
  y: number;
  value?: number;
}

export interface PhysicsState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  onIce: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  invulnTimer: number;
  hitstopTimer: number;
  hp: number;
  maxHp: number;
  lives: number;
  coins: number;
  gems: number;
  score: number;
  combo: number;
  elapsedSec: number;
  distanceMoved: number;
  respawnX: number;
  respawnY: number;
  checkpointReached: boolean;
  standingPlatformId: string | null;
  status: 'playing' | 'victory' | 'gameover';
  defeatReason?: string;
  platforms: RuntimePlatform[];
  blocks: RuntimeBlock[];
  coinsState: RuntimeCoin[];
  enemies: RuntimeEnemy[];
  checkpoints: RuntimeCheckpoint[];
  hazards: HazardDef[];
  goalX: number;
  goalY: number;
  fallLimitY: number;
}

export function createPhysicsState(level: LevelDef): PhysicsState {
  return {
    x: level.spawnX,
    y: level.spawnY,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    onIce: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    invulnTimer: 0,
    hitstopTimer: 0,
    hp: 3,
    maxHp: 3,
    lives: 3,
    coins: 0,
    gems: 0,
    score: 0,
    combo: 0,
    elapsedSec: 0,
    distanceMoved: 0,
    respawnX: level.spawnX,
    respawnY: level.spawnY + 1,
    checkpointReached: false,
    standingPlatformId: null,
    status: 'playing',
    platforms: level.platforms.map((def) => ({
      def,
      x: def.x,
      y: def.y,
      prevX: def.x,
      prevY: def.y,
    })),
    blocks: level.blocks.map((def) => ({
      def,
      hit: false,
      remainingCoins: def.reward === 'multi_coin' ? 3 : 1,
      bumpOffset: 0,
    })),
    coinsState: level.coins.map((def) => ({
      def,
      collected: false,
    })),
    enemies: level.enemies.map((def, i) => ({
      def,
      x: def.x,
      y: def.y,
      vx: def.kind === 'flyer' ? def.speed : -def.speed,
      vy: 0,
      alive: true,
      koTimer: 0,
      phase: i * 1.1,
      telegraphTimer: 0,
    })),
    checkpoints: level.checkpoints.map((def) => ({
      def,
      activated: false,
    })),
    hazards: level.hazards,
    goalX: level.goalX,
    goalY: level.goalY,
    fallLimitY: level.fallLimitY,
  };
}

export function computePlatformPos(def: PlatformDef, timeSec: number): { x: number; y: number } {
  if (def.kind !== 'moving' || !def.moveAxis || !def.moveRange || !def.moveSpeed) {
    return { x: def.x, y: def.y };
  }
  const offset = Math.sin(timeSec * def.moveSpeed + (def.movePhase ?? 0)) * def.moveRange;
  return {
    x: def.moveAxis === 'x' ? def.x + offset : def.x,
    y: def.moveAxis === 'y' ? def.y + offset : def.y,
  };
}

function aabbOverlap(
  ax1: number,
  ay1: number,
  ax2: number,
  ay2: number,
  bx1: number,
  by1: number,
  bx2: number,
  by2: number
): boolean {
  return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
}

export function stepPhysics(state: PhysicsState, input: InputState, rawDt: number): SimEvent[] {
  const events: SimEvent[] = [];
  if (state.status !== 'playing') return events;

  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  if (dt <= 0) return events;

  // Hitstop freezes physics briefly on heavy stomps/impacts
  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return events;
  }

  state.elapsedSec += dt;
  if (state.invulnTimer > 0) {
    state.invulnTimer = Math.max(0, state.invulnTimer - dt);
  }

  // Update moving platforms and compute delta
  for (const p of state.platforms) {
    p.prevX = p.x;
    p.prevY = p.y;
    const next = computePlatformPos(p.def, state.elapsedSec);
    p.x = next.x;
    p.y = next.y;
  }

  // Carry player with standing moving platform
  if (state.grounded && state.standingPlatformId) {
    const plat = state.platforms.find((p) => p.def.id === state.standingPlatformId);
    if (plat) {
      state.x += plat.x - plat.prevX;
      state.y += plat.y - plat.prevY;
    }
  }

  // Horizontal movement
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0) {
    state.facing = moveDir > 0 ? 1 : -1;
    const accel = state.grounded ? (state.onIce ? ICE_ACCEL : GROUND_ACCEL) : AIR_ACCEL;
    state.vx += moveDir * accel * dt;
    if (Math.abs(state.vx) > MAX_RUN_SPEED) {
      state.vx = Math.sign(state.vx) * MAX_RUN_SPEED;
    }
  } else {
    const decel = state.grounded ? (state.onIce ? ICE_DECEL : GROUND_DECEL) : AIR_DECEL;
    const step = decel * dt;
    if (Math.abs(state.vx) <= step) {
      state.vx = 0;
    } else {
      state.vx -= Math.sign(state.vx) * step;
    }
  }

  // Jump buffering & Coyote time
  if (input.jumpJustPressed) {
    state.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else if (state.jumpBufferTimer > 0) {
    state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
  }

  if (state.grounded) {
    state.coyoteTimer = COYOTE_TIME;
  } else if (state.coyoteTimer > 0) {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
  }

  if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0) {
    state.vy = JUMP_VELOCITY;
    state.grounded = false;
    state.standingPlatformId = null;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
    events.push({ type: 'jump', x: state.x, y: state.y });
  }

  // Variable jump height cut when jump is released early
  if (input.jumpJustReleased && state.vy > 4.2) {
    state.vy *= 0.48;
  }

  // Gravity
  state.vy = Math.max(MAX_FALL_SPEED, state.vy + GRAVITY * dt);

  // Horizontal step & solid side collision
  const prevX = state.x;
  state.x += state.vx * dt;
  if (state.x < -2.5) {
    state.x = -2.5;
    state.vx = 0;
  }

  // Solid ground & block horizontal collision
  for (const p of state.platforms) {
    if (p.def.kind !== 'ground') continue;
    const halfW = p.def.width / 2;
    const top = p.y;
    const bottom = p.y - p.def.height;
    if (
      aabbOverlap(
        state.x - PLAYER_HALF_W,
        state.y + 0.08,
        state.x + PLAYER_HALF_W,
        state.y + PLAYER_HEIGHT,
        p.x - halfW,
        bottom,
        p.x + halfW,
        top
      )
    ) {
      if (prevX <= p.x - halfW) {
        state.x = p.x - halfW - PLAYER_HALF_W;
      } else if (prevX >= p.x + halfW) {
        state.x = p.x + halfW + PLAYER_HALF_W;
      }
      state.vx = 0;
    }
  }

  for (const b of state.blocks) {
    const half = 0.5;
    if (
      aabbOverlap(
        state.x - PLAYER_HALF_W,
        state.y + 0.08,
        state.x + PLAYER_HALF_W,
        state.y + PLAYER_HEIGHT,
        b.def.x - half,
        b.def.y - half,
        b.def.x + half,
        b.def.y + half
      )
    ) {
      if (prevX <= b.def.x) {
        state.x = b.def.x - half - PLAYER_HALF_W;
      } else {
        state.x = b.def.x + half + PLAYER_HALF_W;
      }
      state.vx = 0;
    }
  }

  if (state.grounded) {
    state.distanceMoved += Math.abs(state.x - prevX);
  }

  // Vertical step & landing collision
  const prevY = state.y;
  const wasGrounded = state.grounded;
  state.y += state.vy * dt;
  state.grounded = false;
  state.onIce = false;
  state.standingPlatformId = null;

  // Platform landing (all platforms support top-surface landing; ground also blocks from below)
  for (const p of state.platforms) {
    const halfW = p.def.width / 2;
    const top = p.y;
    const horizOverlap = state.x + PLAYER_HALF_W > p.x - halfW && state.x - PLAYER_HALF_W < p.x + halfW;
    if (!horizOverlap) continue;

    if (state.vy <= 0 && prevY >= top - 0.35 && state.y <= top + 0.02) {
      if (p.def.kind === 'bouncy') {
        state.y = top;
        state.vy = BOUNCE_VELOCITY;
        state.grounded = false;
        events.push({ type: 'bounce', x: state.x, y: state.y });
      } else {
        state.y = top;
        state.vy = 0;
        state.grounded = true;
        state.onIce = Boolean(p.def.iceFriction);
        state.standingPlatformId = p.def.id;
        state.combo = 0;
        if (!wasGrounded) {
          events.push({ type: 'land', x: state.x, y: state.y });
        }
      }
    }
  }

  // Block vertical collision (landing on top OR bumping from below)
  for (const b of state.blocks) {
    if (b.bumpOffset > 0) {
      b.bumpOffset = Math.max(0, b.bumpOffset - dt * 3.5);
    }
    const half = 0.5;
    const bTop = b.def.y + half;
    const bBottom = b.def.y - half;
    const horizOverlap = state.x + PLAYER_HALF_W > b.def.x - half && state.x - PLAYER_HALF_W < b.def.x + half;
    if (!horizOverlap) continue;

    // Land on top of block
    if (state.vy <= 0 && prevY >= bTop - 0.25 && state.y <= bTop) {
      state.y = bTop;
      state.vy = 0;
      state.grounded = true;
      state.combo = 0;
      if (!wasGrounded) {
        events.push({ type: 'land', x: state.x, y: state.y });
      }
    } else if (state.vy > 0 && prevY + PLAYER_HEIGHT <= bBottom + 0.28 && state.y + PLAYER_HEIGHT >= bBottom) {
      // Head bump!
      state.y = bBottom - PLAYER_HEIGHT;
      state.vy = -1.5;
      b.bumpOffset = 0.32;
      if (!b.hit) {
        if (b.def.reward === 'heart') {
          b.hit = true;
          state.hp = Math.min(state.maxHp, state.hp + 1);
          state.score += 150;
          events.push({ type: 'heart', x: b.def.x, y: bTop + 0.4, value: 150 });
        } else if (b.def.reward === 'gem') {
          b.hit = true;
          state.gems += 1;
          state.score += 300;
          events.push({ type: 'gem', x: b.def.x, y: bTop + 0.4, value: 300 });
        } else {
          b.remainingCoins -= 1;
          state.coins += 1;
          state.score += 50;
          if (b.remainingCoins <= 0) {
            b.hit = true;
          }
          events.push({ type: 'block_bump', x: b.def.x, y: bTop + 0.4, value: 50 });
        }
      } else {
        events.push({ type: 'block_bump', x: b.def.x, y: bTop + 0.4, value: 0 });
      }
    }
  }

  // Collect coins & hidden star gems
  for (const c of state.coinsState) {
    if (c.collected) continue;
    const dx = state.x - c.def.x;
    const dy = state.y + PLAYER_HEIGHT * 0.5 - c.def.y;
    if (dx * dx + dy * dy < 0.85 * 0.85) {
      c.collected = true;
      if (c.def.isGem) {
        state.gems += 1;
        state.score += 300;
        events.push({ type: 'gem', x: c.def.x, y: c.def.y, value: 300 });
      } else {
        state.coins += 1;
        state.score += 50;
        events.push({ type: 'coin', x: c.def.x, y: c.def.y, value: 50 });
      }
    }
  }

  // Checkpoints
  for (const cp of state.checkpoints) {
    if (!cp.activated && Math.abs(state.x - cp.def.x) < 1.2 && Math.abs(state.y - cp.def.y) < 2.2) {
      cp.activated = true;
      state.checkpointReached = true;
      state.respawnX = cp.def.x;
      state.respawnY = cp.def.y + 0.6;
      state.score += 200;
      events.push({ type: 'checkpoint', x: cp.def.x, y: cp.def.y + 1.5, value: 200 });
    }
  }

  // Update enemies & check player-enemy collision
  for (const e of state.enemies) {
    if (!e.alive) {
      if (e.koTimer > 0) {
        e.koTimer = Math.max(0, e.koTimer - dt);
      }
      continue;
    }

    e.phase += dt * 3.0;

    if (e.def.kind === 'flyer') {
      e.x += e.vx * dt;
      if (e.x <= e.def.minX) {
        e.x = e.def.minX;
        e.vx = Math.abs(e.def.speed);
      } else if (e.x >= e.def.maxX) {
        e.x = e.def.maxX;
        e.vx = -Math.abs(e.def.speed);
      }
      e.y = (e.def.baseY ?? e.def.y) + Math.sin(e.phase * 1.1) * 0.75;
    } else if (e.def.kind === 'hopper') {
      e.x += e.vx * dt;
      if (e.x <= e.def.minX) {
        e.x = e.def.minX;
        e.vx = Math.abs(e.def.speed);
      } else if (e.x >= e.def.maxX) {
        e.x = e.def.maxX;
        e.vx = -Math.abs(e.def.speed);
      }
      if (e.y <= e.def.y + 0.001 && Math.sin(e.phase * 1.2) > 0.92) {
        e.vy = 8.4;
      }
      e.vy += GRAVITY * 0.75 * dt;
      e.y += e.vy * dt;
      if (e.y < e.def.y) {
        e.y = e.def.y;
        e.vy = 0;
      }
    } else if (e.def.kind === 'charger') {
      const distToPlayer = Math.abs(state.x - e.x);
      const speedMult = distToPlayer < 7 && Math.abs(state.y - e.y) < 2.2 ? 1.45 : 0.75;
      if (distToPlayer < 7 && Math.abs(state.y - e.y) < 2.2) {
        e.telegraphTimer = Math.min(1, e.telegraphTimer + dt * 4);
      } else {
        e.telegraphTimer = Math.max(0, e.telegraphTimer - dt * 2);
      }
      e.x += Math.sign(e.vx) * e.def.speed * speedMult * dt;
      if (e.x <= e.def.minX) {
        e.x = e.def.minX;
        e.vx = Math.abs(e.def.speed);
      } else if (e.x >= e.def.maxX) {
        e.x = e.def.maxX;
        e.vx = -Math.abs(e.def.speed);
      }
    } else {
      // patrol
      e.x += e.vx * dt;
      if (e.x <= e.def.minX) {
        e.x = e.def.minX;
        e.vx = Math.abs(e.def.speed);
      } else if (e.x >= e.def.maxX) {
        e.x = e.def.maxX;
        e.vx = -Math.abs(e.def.speed);
      }
    }

    // Player <-> Enemy collision
    const eHalfW = 0.44;
    const eHeight = 0.88;
    if (
      aabbOverlap(
        state.x - PLAYER_HALF_W,
        state.y,
        state.x + PLAYER_HALF_W,
        state.y + PLAYER_HEIGHT,
        e.x - eHalfW,
        e.y,
        e.x + eHalfW,
        e.y + eHeight
      )
    ) {
      // Top stomp check: player falling and feet above enemy midpoint
      const isStomp = state.vy < 0.8 && prevY >= e.y + eHeight * 0.42;
      if (isStomp) {
        e.alive = false;
        e.koTimer = 0.4;
        state.vy = 11.4;
        state.combo += 1;
        const pts = 100 * state.combo;
        state.score += pts;
        state.hitstopTimer = 0.04;
        events.push({ type: 'stomp', x: e.x, y: e.y + eHeight, value: pts });
      } else if (state.invulnTimer <= 0) {
        if (applyDamage(state, events, e.x)) return events;
      }
    }
  }

  // Hazards
  if (state.invulnTimer <= 0) {
    for (const h of state.hazards) {
      const halfW = h.width / 2;
      const hazardTop = h.kind === 'lava_jet' ? h.y + 1.15 : h.y + 0.55;
      if (
        aabbOverlap(
          state.x - PLAYER_HALF_W * 0.8,
          state.y,
          state.x + PLAYER_HALF_W * 0.8,
          state.y + PLAYER_HEIGHT * 0.8,
          h.x - halfW,
          h.y,
          h.x + halfW,
          hazardTop
        )
      ) {
        if (applyDamage(state, events, h.x)) return events;
      }
    }
  }

  // Pit / Lava fall check
  if (state.y < state.fallLimitY) {
    state.lives -= 1;
    if (state.lives <= 0) {
      state.hp = 0;
      state.status = 'gameover';
      state.defeatReason = 'Fell into the abyss';
      events.push({ type: 'gameover', x: state.x, y: state.y });
    } else {
      state.hp = state.maxHp;
      state.x = state.respawnX;
      state.y = state.respawnY;
      state.vx = 0;
      state.vy = 0;
      state.invulnTimer = 1.6;
      events.push({ type: 'hurt', x: state.x, y: state.y });
    }
    return events;
  }

  // Goal reached!
  if (state.x >= state.goalX - 0.7 && Math.abs(state.y - state.goalY) < 4.5) {
    state.status = 'victory';
    state.score += 500 + state.hp * 100 + state.lives * 150;
    events.push({ type: 'victory', x: state.goalX, y: state.goalY + 2, value: state.score });
  }

  return events;
}

function applyDamage(state: PhysicsState, events: SimEvent[], sourceX: number): boolean {
  state.hp -= 1;
  state.combo = 0;
  state.invulnTimer = 1.4;
  state.hitstopTimer = 0.05;
  state.vy = 7.5;
  state.vx = state.x < sourceX ? -5.5 : 5.5;

  if (state.hp <= 0) {
    state.lives -= 1;
    if (state.lives <= 0) {
      state.hp = 0;
      state.status = 'gameover';
      state.defeatReason = 'Out of hearts';
      events.push({ type: 'gameover', x: state.x, y: state.y });
      return true;
    } else {
      state.hp = state.maxHp;
      state.x = state.respawnX;
      state.y = state.respawnY;
      state.vx = 0;
      state.vy = 0;
      events.push({ type: 'hurt', x: state.x, y: state.y });
      return false;
    }
  } else {
    events.push({ type: 'hurt', x: state.x, y: state.y });
    return false;
  }
}
