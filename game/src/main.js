// Gobble Run — entry point. Owns the canvas, the screen state machine
// (title → play → end), the fixed-step loop and the ?shot= screenshot
// mode. Rules live in world.js, drawing in render.js.
import { GROUND_Y, STEP, VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, resetWorld, stepWorld, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_HIT, EVENT_PICKUP, EVENT_SPOTTED, EVENT_STAGE } from './world.js';
import { BUTTONS, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE, drawEnd, drawTitle, drawWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');
const world = createWorld(seed);

let screen = SCREEN_TITLE;
let time = 0;
let hoverButton = null;
let lastStepAt = 0;
let acc = 0;

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  audio.unlock();
  input.anyKey = false;
  resetWorld(world, seed);
  screen = SCREEN_PLAY;
  audio.gobble();
  setStatus('Gobble Run started — run! The farmer is behind you.');
}

function backToTitle() {
  resetWorld(world, seed);
  screen = SCREEN_TITLE;
  setStatus('Gobble Run — press any key or click START ESCAPE.');
}

function inButton(click, b) {
  return click && click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h;
}

function handleEvents(events) {
  if (events & EVENT_HIT) {
    audio.thud();
    setStatus(`Ouch! ${world.turkey.lives} ${world.turkey.lives === 1 ? 'life' : 'lives'} left.`);
  }
  if (events & EVENT_PICKUP) audio.pickup();
  if (events & EVENT_SPOTTED) audio.alarm();
  if (events & EVENT_STAGE) {
    audio.stageClear();
    setStatus(world.message);
  }
  if (world.lastJumped) audio.jump();
  if (events & EVENT_ESCAPED) {
    screen = SCREEN_END;
    audio.escapeJingle();
    setStatus(`You escaped! Final score ${Math.floor(world.score)}.`);
  }
  if (events & EVENT_CAUGHT) {
    screen = SCREEN_END;
    audio.caughtSting();
    setStatus(`Caught! Final score ${Math.floor(world.score)}. Press R to run again.`);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (lastStepAt === 0) lastStepAt = now;
  let dt = (now - lastStepAt) / 1000;
  lastStepAt = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;

  // Mouse hover for buttons (pointer position tracked via last click only;
  // hover uses mousemove through the same canvas rect).
  const click = input.click;
  input.click = null;

  if (screen === SCREEN_TITLE) {
    // Idle world rolls behind the title.
    while (acc >= STEP) {
      stepWorld(world, { left: false, right: false, jump: false, sprint: false, hide: false });
      acc -= STEP;
      if (world.over) resetWorld(world, seed);
    }
    time += dt;
    if (click && inButton(click, BUTTONS.start)) startGame();
    else if (input.anyKey) { input.anyKey = false; startGame(); }
    drawTitle(ctx, world, time, hoverButton);
  } else if (screen === SCREEN_PLAY) {
    // Step counter for footstep sounds.
    while (acc >= STEP) {
      const events = stepWorld(world, input);
      acc -= STEP;
      handleEvents(events);
      if (screen !== SCREEN_PLAY) break;
    }
    time += dt;
    // Mute toggle: the ♪ button or the M key.
    if (click && inButton(click, BUTTONS.mute)) audio.toggleMute();
    drawWorld(ctx, world, time);
  } else {
    // End screen: R or the button restarts (see the keydown listener).
    if (click && inButton(click, BUTTONS.restart)) startGame();
    drawEnd(ctx, world, hoverButton);
  }
}

// Hover tracking for button highlighting.
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
  const y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
  const b = screen === SCREEN_TITLE ? BUTTONS.start : screen === SCREEN_END ? BUTTONS.restart : null;
  hoverButton = b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
    ? (screen === SCREEN_TITLE ? 'start' : 'restart') : null;
});

// R restarts from the end screen (and from play, as a quick retry).
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyR' && screen !== SCREEN_TITLE) startGame();
  if (event.code === 'KeyM') audio.toggleMute();
});

// ---- deterministic screenshot mode: ?shot=start|play|end|caught&seed=N
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, 4, null);
  else if (screen === SCREEN_END) drawEnd(ctx, world, null);
  else drawWorld(ctx, world, 24);
  setStatus(`Gobble Run — screenshot scene "${shotName}".`);
  document.title = `Gobble Run — ${shotName}`;
} else {
  setStatus('Gobble Run — press any key or click START ESCAPE.');
  requestAnimationFrame(frame);
}

// Playtest + debugging hooks (read-only from the console).
window.__game = {
  world, input, audio,
  get screen() { return screen; },
  start: startGame,
  toTitle: backToTitle,
  step: (inp) => stepWorld(world, inp || { left: false, right: false, jump: false, sprint: false, hide: false }),
};
