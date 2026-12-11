import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS } from './levels';
import { createPhysicsState, JUMP_VELOCITY, stepPhysics } from './physics';
import { InputState } from './types';

const NO_INPUT: InputState = {
  left: false,
  right: false,
  jumpHeld: false,
  jumpJustPressed: false,
  jumpJustReleased: false,
};

test('all 5 requested worlds exist with distinct themes, gems, bridges, and checkpoints', () => {
  assert.equal(LEVELS.length, 5);
  assert.deepEqual(
    LEVELS.map((l) => l.theme),
    ['grass', 'forest', 'desert', 'snow', 'lava']
  );
  for (const lvl of LEVELS) {
    assert.ok(lvl.checkpoints.length >= 1, `${lvl.name} missing checkpoint`);
    assert.ok(lvl.platforms.some((p) => p.kind === 'bridge'), `${lvl.name} missing bridge`);
    assert.ok(lvl.platforms.some((p) => p.kind === 'floating'), `${lvl.name} missing floating platform`);
    const gems = lvl.coins.filter((c) => c.isGem);
    assert.equal(gems.length, 3, `${lvl.name} should have 3 hidden star gems`);
  }
});

test('player survives first 3 seconds without input in every world', () => {
  for (const lvl of LEVELS) {
    const state = createPhysicsState(lvl);
    for (let i = 0; i < 90; i++) {
      stepPhysics(state, NO_INPUT, 1 / 30);
    }
    assert.equal(state.status, 'playing', `Failed idle survival in ${lvl.name}`);
    assert.equal(state.hp, state.maxHp);
    assert.equal(state.grounded, true);
  }
});

test('running right and left updates position, facing, and distanceMoved', () => {
  const state = createPhysicsState(LEVELS[0]);
  // Settle on ground first
  for (let i = 0; i < 15; i++) stepPhysics(state, NO_INPUT, 1 / 30);

  const startX = state.x;
  for (let i = 0; i < 15; i++) {
    stepPhysics(state, { ...NO_INPUT, right: true }, 1 / 30);
  }
  assert.equal(state.facing, 1);
  assert.ok(state.x > startX + 1.5);
  assert.ok(state.distanceMoved > 1.5);

  const midX = state.x;
  for (let i = 0; i < 15; i++) {
    stepPhysics(state, { ...NO_INPUT, left: true }, 1 / 30);
  }
  assert.equal(state.facing, -1);
  assert.ok(state.x < midX - 1.0);
});

test('jump, variable jump cut, and coyote time work properly', () => {
  const state = createPhysicsState(LEVELS[0]);
  for (let i = 0; i < 15; i++) stepPhysics(state, NO_INPUT, 1 / 30);

  // Jump
  const events = stepPhysics(
    state,
    { ...NO_INPUT, jumpHeld: true, jumpJustPressed: true },
    1 / 60
  );
  assert.ok(events.some((e) => e.type === 'jump'));
  assert.equal(state.grounded, false);
  assert.ok(state.vy > JUMP_VELOCITY - 1.0);

  // Early release cuts upward velocity
  const vyBeforeCut = state.vy;
  stepPhysics(state, { ...NO_INPUT, jumpJustReleased: true }, 1 / 60);
  assert.ok(state.vy < vyBeforeCut * 0.65);

  // Coyote time allows jump briefly after walking off ledge
  const coyoteState = createPhysicsState(LEVELS[0]);
  coyoteState.grounded = false;
  coyoteState.coyoteTimer = 0.08;
  const coyoteEvents = stepPhysics(
    coyoteState,
    { ...NO_INPUT, jumpHeld: true, jumpJustPressed: true },
    1 / 60
  );
  assert.ok(coyoteEvents.some((e) => e.type === 'jump'));
});

test('collecting coins, gems, and bumping mystery blocks increases score', () => {
  const state = createPhysicsState(LEVELS[0]);
  for (let i = 0; i < 15; i++) stepPhysics(state, NO_INPUT, 1 / 30);

  // Run right across initial coin row (x=6.5..9.1)
  for (let i = 0; i < 35; i++) {
    stepPhysics(state, { ...NO_INPUT, right: true }, 1 / 30);
  }
  assert.ok(state.coins >= 3, `Expected >= 3 coins, got ${state.coins}`);
  assert.ok(state.score >= 150);

  // Position under mystery block at x=10, y=3.4 and jump up
  state.x = 10;
  state.y = 0;
  state.grounded = true;
  state.vy = 0;
  stepPhysics(state, { ...NO_INPUT, jumpHeld: true, jumpJustPressed: true }, 1 / 60);
  let bumped = false;
  for (let i = 0; i < 20; i++) {
    const evs = stepPhysics(state, { ...NO_INPUT, jumpHeld: true }, 1 / 60);
    if (evs.some((e) => e.type === 'block_bump')) bumped = true;
  }
  assert.equal(bumped, true);
});

test('stomping enemy defeats it and hitting from side deals damage', () => {
  const state = createPhysicsState(LEVELS[0]);
  const enemy = state.enemies[0];

  // Stomp from above
  state.x = enemy.x;
  state.y = enemy.y + 1.05;
  state.vy = -6.0;
  state.grounded = false;
  let stomped = false;
  for (let i = 0; i < 4; i++) {
    const stompEvs = stepPhysics(state, NO_INPUT, 1 / 30);
    if (stompEvs.some((e) => e.type === 'stomp')) {
      stomped = true;
      break;
    }
  }
  assert.equal(stomped, true);
  assert.equal(enemy.alive, false);
  assert.ok(state.vy > 8);

  // Side collision on second enemy hurts player
  const enemy2 = state.enemies[1];
  state.hitstopTimer = 0;
  state.x = enemy2.x;
  state.y = enemy2.y;
  state.vy = 0;
  state.grounded = true;
  const hurtEvs = stepPhysics(state, NO_INPUT, 1 / 60);
  assert.ok(hurtEvs.some((e) => e.type === 'hurt'));
  assert.equal(state.hp, 2);
});

test('checkpoint activation, goal victory, and abyss game over work correctly', () => {
  const state = createPhysicsState(LEVELS[0]);
  const cp = state.checkpoints[0];
  state.x = cp.def.x;
  state.y = cp.def.y;
  const cpEvs = stepPhysics(state, NO_INPUT, 1 / 60);
  assert.ok(cpEvs.some((e) => e.type === 'checkpoint'));
  assert.equal(state.checkpointReached, true);
  assert.equal(state.respawnX, cp.def.x);

  // Reach goal
  state.x = state.goalX;
  state.y = state.goalY;
  const winEvs = stepPhysics(state, NO_INPUT, 1 / 60);
  assert.ok(winEvs.some((e) => e.type === 'victory'));
  assert.equal(state.status, 'victory');

  // Abyss game over when 1 life left
  const loseState = createPhysicsState(LEVELS[0]);
  loseState.lives = 1;
  loseState.y = loseState.fallLimitY - 1;
  const loseEvs = stepPhysics(loseState, NO_INPUT, 1 / 60);
  assert.ok(loseEvs.some((e) => e.type === 'gameover'));
  assert.equal(loseState.status, 'gameover');
});
