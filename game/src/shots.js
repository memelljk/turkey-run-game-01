// Deterministic screenshot scenes behind ?shot=start|play|end|caught.
// Each one plays the real rules forward from a fresh seeded world with
// a simple autopilot, so every frame is a moment a real game reaches
// and the same seed always gives the same frame.
import { STEP } from './config.js';
import { stepWorld, resetWorld, EVENT_ESCAPED, EVENT_CAUGHT } from './world.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const LIMIT_SECONDS = 600;
const SAMPLE_DT = STEP;

// Jump when a ground hazard is just ahead. Falling knives are left
// alone: they land where the turkey was a moment ago, and jumping
// under one is worse than running past it.
function dangerAhead(world) {
  const t = world.turkey;
  for (const e of world.entities) {
    if (!e.active) continue;
    if (e.kind === 'corn' || e.kind === 'feather' || e.kind === 'hay') continue;
    if (e.kind === 'knifeFall' || e.kind === 'knifeThrow') continue;
    const ahead = e.x - (t.x + t.width);
    // Jump ~0.5 s before impact: the arc (1.08 s airtime) then carries
    // the turkey over the whole obstacle instead of landing on it.
    if (ahead > -10 && ahead < 130) return true;
  }
  return false;
}

// The good pilot: sprint always, jump the hazards, hide when the
// farmer is breathing down its neck and a haystack is at hand.
function goodPilot(world) {
  const t = world.turkey;
  let hide = false;
  if (world.farmer.gap < 70) {
    const hay = world.entities.find((e) => e.active && e.kind === 'hay' && Math.abs((e.x + e.w / 2) - (t.x + t.width / 2)) < 70);
    if (hay) hide = true;
  }
  return {
    left: false, right: false,
    jump: t.grounded && dangerAhead(world),
    sprint: true,
    hide,
  };
}

// The doomed pilot: never jumps, never sprints — the farmer catches it.
// (It also never hides: a turkey standing in the open is dinner.)
function doomedPilot() {
  return { left: false, right: false, jump: false, sprint: false, hide: false };
}

/**
 * Set `world` to the named scene (start, play, end or caught; any other
 * name is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  resetWorld(world, world.seed);
  if (name !== 'play' && name !== 'end' && name !== 'caught') {
    for (let i = 0; i < START_SECONDS / STEP; i++) stepWorld(world, { left: false, right: false, jump: false, sprint: false, hide: false });
    return { screen: SCREEN_TITLE };
  }
  if (name === 'caught') {
    for (let i = 0; i < LIMIT_SECONDS / STEP; i++) {
      const ev = stepWorld(world, doomedPilot());
      if (ev & EVENT_CAUGHT) break;
      if (world.over) break;
    }
    return { screen: SCREEN_END };
  }
  const limit = name === 'end' ? LIMIT_SECONDS : PLAY_SECONDS;
  const pilot = goodPilot;
  for (let i = 0; i < limit / STEP; i++) {
    const ev = stepWorld(world, pilot(world));
    if (world.over) break;
  }
  return { screen: world.over ? SCREEN_END : SCREEN_PLAY };
}
