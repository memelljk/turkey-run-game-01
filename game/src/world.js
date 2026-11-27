// The world: one scrolling escape route. It owns the turkey, the
// farmer, the spawned hazards and pickups, the stage clock and the
// score — and nothing else. Rendering and input live elsewhere.
import { ESCAPE_DISTANCE, GROUND_Y, HAZARD, METRES_PER_PX, SCORE, SPAWN, STAGES, STEP, TURKEY, VIEW } from './config.js';
import { makeRng, pickWeighted, randInt } from './random.js';
import { createTurkey, hurtTurkey, updateTurkey } from './turkey.js';
import { createFarmer, farmerCaught, updateFarmer } from './farmer.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_STAGE = 16;
export const EVENT_SPOTTED = 32;

export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_CRATE = 'crate';
export const KIND_OVEN = 'oven';
export const KIND_TRAP = 'trap';
export const KIND_KNIFE_FALL = 'knifeFall';
export const KIND_KNIFE_THROW = 'knifeThrow';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';
export const KIND_HAY = 'hay';

function stageIndex(distance) {
  for (let i = 0; i < STAGES.length; i++) {
    if (distance < STAGES[i].end) return i;
  }
  return STAGES.length - 1;
}

export function createWorld(seed = 1) {
  const world = {
    seed,
    rng: makeRng(seed),
    turkey: createTurkey(),
    farmer: createFarmer(),
    entities: [], // {kind, x, y, w, h, vy, vx, active, passed}
    distance: 0,
    score: 0,
    time: 0,
    speed: TURKEY.runSpeed,
    stage: 0,
    over: false,
    escaped: false,
    caught: false,
    message: '',
    messageTimer: 0,
    featherBoost: 0, // seconds of extra speed left
    hideCooldown: 0,
    spawnTimers: { hazard: 1.2, corn: 0.6, feather: 5, hay: 4 },
    stepCount: 0,
  };
  return world;
}

export function resetWorld(world, seed = 1) {
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
}

function hazardKinds(stage) {
  if (stage === 0) return [KIND_FENCE, KIND_BALE, KIND_TRAP];
  if (stage === 1) return [KIND_BALE, KIND_CRATE, KIND_TRAP, KIND_KNIFE_FALL];
  return [KIND_CRATE, KIND_OVEN, KIND_KNIFE_FALL, KIND_KNIFE_THROW, KIND_TRAP];
}

function spawnHazard(world) {
  const stage = world.stage;
  const kinds = hazardKinds(stage);
  const weights = kinds.map((k) => (k === KIND_KNIFE_THROW ? 1 : k === KIND_KNIFE_FALL ? 1.4 : 2));
  const kind = pickWeighted(world.rng, kinds, weights);
  const x = VIEW.width + 40;
  if (kind === KIND_KNIFE_FALL) {
    const tx = world.turkey.x + randInt(world.rng, -30, 160);
    world.entities.push({ kind, x: tx, y: -30, w: 12, h: 44, vy: HAZARD.knifeFallSpeed + stage * 40, vx: 0, active: true, spin: world.rng() * 6 });
  } else if (kind === KIND_KNIFE_THROW) {
    world.entities.push({ kind, x, y: GROUND_Y - 120 - randInt(world.rng, 0, 60), w: 34, h: 10, vy: 0, vx: -(HAZARD.knifeThrowSpeed + stage * 30), active: true, spin: 0 });
  } else if (kind === KIND_OVEN) {
    world.entities.push({ kind, x, y: GROUND_Y - 84, w: 74, h: 84, vy: 0, vx: 0, active: true, heat: world.rng() * 6 });
  } else if (kind === KIND_TRAP) {
    world.entities.push({ kind, x, y: GROUND_Y - 12, w: 52, h: 12, vy: 0, vx: 0, active: true, snapped: false });
  } else if (kind === KIND_BALE) {
    world.entities.push({ kind, x, y: GROUND_Y - 52, w: 62, h: 52, vy: 0, vx: 0, active: true });
  } else if (kind === KIND_CRATE) {
    world.entities.push({ kind, x, y: GROUND_Y - 46, w: 48, h: 46, vy: 0, vx: 0, active: true });
  } else {
    world.entities.push({ kind, x, y: GROUND_Y - 54, w: 56, h: 54, vy: 0, vx: 0, active: true });
  }
}

function spawnPickup(world, kind) {
  const x = VIEW.width + 40;
  if (kind === KIND_CORN) {
    world.entities.push({ kind, x, y: GROUND_Y - 60 - randInt(world.rng, 0, 90), w: 26, h: 30, vy: 0, vx: 0, active: true, bob: world.rng() * 6 });
  } else if (kind === KIND_FEATHER) {
    world.entities.push({ kind, x, y: GROUND_Y - 110 - randInt(world.rng, 0, 60), w: 24, h: 26, vy: 0, vx: 0, active: true, bob: 0 });
  } else {
    // Haystack: a hiding spot, wide and low.
    world.entities.push({ kind, x, y: GROUND_Y - 58, w: 84, h: 58, vy: 0, vx: 0, active: true });
  }
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function turkeyBox(t) {
  return { x: t.x + 4, y: t.y + 4, w: t.width - 8, h: t.height - 6 };
}

// One fixed step. `input` is {left,right,jump,sprint,hide}. Returns an
// event bitmask; callers play sounds and switch screens from it.
export function stepWorld(world, input, dt = STEP) {
  if (world.over) return EVENT_NONE;
  const t = world.turkey;
  const f = world.farmer;
  let events = EVENT_NONE;
  world.time += dt;
  world.stepCount += 1;

  // --- hiding: H near a haystack makes the turkey vanish; the farmer searches.
  const hayNear = world.entities.find((e) => e.active && e.kind === KIND_HAY && Math.abs((e.x + e.w / 2) - (t.x + t.width / 2)) < 70);
  if (input.hide && hayNear && t.grounded && world.hideCooldown <= 0) {
    if (!t.hidden) { t.hidden = true; events |= EVENT_SPOTTED; }
  }
  if (t.hidden) {
    if (!hayNear || !input.hide) {
      t.hidden = false;
      world.hideCooldown = 1.2; // a breath before hiding again
    }
  }
  if (world.hideCooldown > 0) world.hideCooldown -= dt;

  // --- forward speed: sprint + feather boost, slower while hidden.
  let speed = t.sprinting || input.sprint ? TURKEY.sprintSpeed : TURKEY.runSpeed;
  if (world.featherBoost > 0) { speed += 45; world.featherBoost -= dt; }
  if (t.hidden) speed = TURKEY.runSpeed * 0.45;
  world.speed = speed;
  world.distance += speed * dt * METRES_PER_PX;
  world.score += speed * dt * METRES_PER_PX * SCORE.metre;

  // --- stage changes.
  const stage = stageIndex(world.distance);
  if (stage !== world.stage) {
    world.stage = stage;
    world.score += SCORE.stageBonus;
    world.message = stage === 1 ? 'Into the barn — mind the knives!' : 'The kitchen! Dodge the oven and carving knives!';
    world.messageTimer = 3;
    events |= EVENT_STAGE;
  }
  if (world.messageTimer > 0) world.messageTimer -= dt;

  // --- turkey + farmer.
  const jumped = updateTurkey(t, input, dt, speed);
  world.lastJumped = jumped;
  const moodChanged = updateFarmer(f, !t.hidden, speed, dt);
  if (moodChanged && (f.mood === 'chase' || f.mood === 'corner') && !f.alarmPlayed) {
    f.alarmPlayed = true;
    events |= EVENT_SPOTTED;
  }

  // --- spawning, paced per stage.
  const pacing = SPAWN[world.stage];
  world.spawnTimers.hazard -= dt;
  world.spawnTimers.corn -= dt;
  world.spawnTimers.feather -= dt;
  world.spawnTimers.hay -= dt;
  if (world.spawnTimers.hazard <= 0) { spawnHazard(world); world.spawnTimers.hazard = pacing.hazard * (0.8 + world.rng() * 0.5); }
  if (world.spawnTimers.corn <= 0) { spawnPickup(world, KIND_CORN); world.spawnTimers.corn = pacing.corn * (0.8 + world.rng() * 0.6); }
  if (world.spawnTimers.feather <= 0) { spawnPickup(world, KIND_FEATHER); world.spawnTimers.feather = pacing.feather; }
  if (world.spawnTimers.hay <= 0) { spawnPickup(world, KIND_HAY); world.spawnTimers.hay = pacing.hay; }

  // --- move + collide entities.
  const box = turkeyBox(t);
  for (const e of world.entities) {
    if (!e.active) continue;
    e.x -= speed * dt;
    if (e.kind === KIND_KNIFE_FALL) { e.y += e.vy * dt; e.spin += dt * 9; }
    if (e.kind === KIND_KNIFE_THROW) { e.x -= (HAZARD.knifeThrowSpeed * dt) * 0.6; e.spin += dt * 12; }
    if (e.x + e.w < -80 || e.y > VIEW.height + 60) { e.active = false; continue; }
    if (e.kind === KIND_CORN || e.kind === KIND_FEATHER) {
      e.bobPhase = (e.bobPhase ?? 0) + dt * 4;
      if (overlap(box, e)) {
        e.active = false;
        if (e.kind === KIND_CORN) world.score += SCORE.corn;
        else { world.score += SCORE.feather; world.featherBoost = 4; }
        events |= EVENT_PICKUP;
      }
      continue;
    }
    if (e.kind === KIND_HAY) continue; // shelter, not a hit
    if (t.hidden) continue; // hidden turkeys cannot be hit
    if (overlap(box, e)) {
      e.active = false;
      if (hurtTurkey(t)) {
        events |= EVENT_HIT;
        f.gap = Math.max(8, f.gap - 40); // a stumble lets the farmer close in
        if (t.lives <= 0) {
          world.over = true; world.caught = true;
          events |= EVENT_CAUGHT;
        }
      }
    }
  }
  world.entities = world.entities.filter((e) => e.active);

  // --- caught by the farmer, or escaped through the forest gate.
  // A hidden turkey can never be grabbed: the farmer only searches.
  if (!world.over && !t.hidden && farmerCaught(f)) {
    world.over = true; world.caught = true;
    events |= EVENT_CAUGHT;
  }
  if (!world.over && world.distance >= ESCAPE_DISTANCE) {
    world.over = true; world.escaped = true;
    world.score += SCORE.escapeBonus;
    events |= EVENT_ESCAPED;
  }
  return events;
}
