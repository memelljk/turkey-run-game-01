// The turkey: a run-and-jump hero with a jump arc, a sprint, a hide
// state and a short invulnerability window after every hit.
import { GROUND_Y, TURKEY } from './config.js';

export function createTurkey() {
  return {
    x: TURKEY.x, y: GROUND_Y - TURKEY.height,
    width: TURKEY.width, height: TURKEY.height,
    vy: 0, grounded: true,
    lives: TURKEY.maxLives,
    hidden: false, hiding: false,
    invuln: 0, // seconds left of post-hit flashing
    sprinting: false,
    runPhase: 0, // drives the leg animation
    facing: 1,
  };
}

// Returns true when a fresh jump starts (used for the jump sound).
export function updateTurkey(t, input, dt, speed) {
  let jumped = false;
  if (input.jump && t.grounded && !t.hidden) {
    t.vy = -TURKEY.jumpSpeed;
    t.grounded = false;
    jumped = true;
  }
  if (!t.grounded) {
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y - t.height) {
      t.y = GROUND_Y - t.height;
      t.vy = 0;
      t.grounded = true;
    }
  }
  // Nudge left/right relative to the run; the world scrolls either way.
  // The turkey never leaves the playfield: 70 px from the left edge keeps
  // the farmer's approach visible, 560 px keeps the goal in sight.
  if (input.left) t.x = Math.max(70, t.x - TURKEY.backSpeed * dt);
  if (input.right) t.x = Math.min(560, t.x + TURKEY.backSpeed * dt);
  t.sprinting = input.sprint && t.grounded && !t.hidden;
  t.runPhase += dt * (t.sprinting ? 16 : 11);
  if (t.invuln > 0) t.invuln -= dt;
  return jumped;
}

// A hit costs one life and a knock-back; returns false when already invulnerable.
export function hurtTurkey(t) {
  if (t.invuln > 0 || t.hidden) return false;
  t.lives -= 1;
  t.invuln = TURKEY.invulnSeconds;
  t.x = Math.max(70, t.x - 26);
  return true;
}

// Draw the turkey at its current pose (canvas-space coordinates).
export function drawTurkey(ctx, t, time) {
  const x = t.x, y = t.y, w = t.width, h = t.height;
  const bob = t.grounded ? Math.sin(t.runPhase) * 2 : 0;
  const blink = t.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  ctx.translate(x + w / 2, y + h + bob * 0.3);
  // Tail feathers, fanned.
  ctx.fillStyle = '#5d3a1a';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.28);
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.72, 7, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.86, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d3a1a';
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#8d5a2b';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.42, w * 0.42, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing, flapping with the run.
  const flap = t.grounded ? Math.sin(t.runPhase) * 0.35 : -0.5;
  ctx.fillStyle = '#6e4420';
  ctx.save();
  ctx.translate(-4, -h * 0.45);
  ctx.rotate(flap);
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Neck + head.
  ctx.fillStyle = '#a06a35';
  ctx.fillRect(8, -h * 0.95, 10, h * 0.5);
  ctx.beginPath();
  ctx.arc(13, -h * 0.95, 11, 0, Math.PI * 2);
  ctx.fill();
  // Beak + wattle + eye.
  ctx.fillStyle = '#f39c12';
  ctx.beginPath();
  ctx.moveTo(22, -h * 0.98);
  ctx.lineTo(34, -h * 0.92);
  ctx.lineTo(22, -h * 0.86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(16, -h * 0.82, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(16, -h * 0.98, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#e67e22';
  ctx.lineWidth = 3;
  const legSwing = t.grounded ? Math.sin(t.runPhase) * 6 : 3;
  ctx.beginPath();
  ctx.moveTo(-6, -6); ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(6, -6); ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();
  ctx.restore();
}
