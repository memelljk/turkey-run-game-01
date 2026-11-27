// The farmer: a four-mood pursuer. PATROL ambles behind, SEARCH sweeps
// the haystacks when the turkey hides, CHASE sprints when the turkey is
// spotted close, CORNER lunges when the gap is nearly closed. The mood
// is pure state — the world only feeds it the gap and the turkey's
// visibility — so it is easy to read and to tune.
import { FARMER, GROUND_Y } from './config.js';

export const MOOD_PATROL = 'patrol';
export const MOOD_SEARCH = 'search';
export const MOOD_CHASE = 'chase';
export const MOOD_CORNER = 'corner';

export function createFarmer() {
  return {
    gap: 170, // px behind the turkey's left edge
    mood: MOOD_PATROL,
    x: 0, y: GROUND_Y - FARMER.height,
    width: FARMER.width, height: FARMER.height,
    walkPhase: 0, searchTimer: 0, alarmPlayed: false,
  };
}

// Advance the farmer one step. `turkeyVisible` is false while hidden in
// hay; `turkeySpeed` is the turkey's forward speed (sprinting pulls away).
export function updateFarmer(f, turkeyVisible, turkeySpeed, dt) {
  const prevMood = f.mood;
  if (!turkeyVisible) {
    f.mood = MOOD_SEARCH;
    f.searchTimer += dt;
  } else if (f.gap <= FARMER.cornerGap) {
    f.mood = MOOD_CORNER;
  } else if (f.gap <= FARMER.chaseGap) {
    f.mood = MOOD_CHASE;
  } else {
    f.mood = MOOD_PATROL;
  }
  if (f.mood !== prevMood) f.alarmPlayed = false;

  let speed;
  let drift;
  if (f.mood === MOOD_SEARCH) {
    speed = FARMER.searchSpeed;
    // After 3 s of finding nothing the farmer gives up and drifts back.
    drift = f.searchTimer > 3 ? 10 : 2;
    if (f.searchTimer > 3) f.searchTimer = 0;
  }
  else if (f.mood === MOOD_CHASE) { speed = FARMER.chaseSpeed; drift = FARMER.driftChase; }
  else if (f.mood === MOOD_CORNER) { speed = FARMER.cornerSpeed; drift = -8; }
  else { speed = FARMER.patrolSpeed; drift = FARMER.driftPatrol; }

  // The gap closes when the farmer outruns the turkey, and vice versa.
  f.gap += (turkeySpeed - speed) * dt + drift * dt;
  if (!turkeyVisible && f.gap < 26) f.gap = 26; // searching, never grabs a hidden turkey
  if (f.gap < -6) f.gap = -6; // caught: overlap
  if (f.gap > 160) f.gap = 160; // stays on screen, always a threat
  f.walkPhase += dt * (speed / 9);
  return f.mood !== prevMood;
}

export function farmerCaught(f) {
  return f.gap <= 0;
}

// Draw the farmer at his screen position, derived from the turkey.
export function drawFarmer(ctx, f, turkeyX) {
  const x = turkeyX - f.gap - f.width;
  const y = GROUND_Y - f.height;
  const swing = Math.sin(f.walkPhase) * 5;
  ctx.save();
  ctx.translate(x + f.width / 2, y + f.height);
  // Legs (overalls).
  ctx.strokeStyle = '#2c4a6e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-8, -34); ctx.lineTo(-8 + swing, 0);
  ctx.moveTo(8, -34); ctx.lineTo(8 - swing, 0);
  ctx.stroke();
  // Torso: blue shirt + overalls bib.
  ctx.fillStyle = '#3e6fb0';
  ctx.fillRect(-20, -78, 40, 46);
  ctx.fillStyle = '#2c4a6e';
  ctx.fillRect(-16, -66, 32, 34);
  ctx.fillStyle = '#d9b23c';
  ctx.fillRect(-16, -66, 32, 5);
  // Arms: one reaching forward when chasing or cornering.
  ctx.strokeStyle = '#3e6fb0';
  ctx.lineWidth = 8;
  const reach = (f.mood === MOOD_CHASE || f.mood === MOOD_CORNER) ? 16 : 4;
  ctx.beginPath();
  ctx.moveTo(14, -70); ctx.lineTo(26 + reach, -58 + Math.sin(f.walkPhase) * 3);
  ctx.moveTo(-14, -70); ctx.lineTo(-24, -56);
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#f0c08c';
  ctx.beginPath();
  ctx.arc(4, -88, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b23c';
  ctx.beginPath();
  ctx.ellipse(4, -98, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-10, -112, 28, 14);
  // Moustache + angry eye.
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(6, -84, 16, 4);
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(14, -92, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Mood bubble: a "?" while searching, "!" while chasing or cornering.
  if (f.mood === MOOD_SEARCH || f.mood === MOOD_CHASE || f.mood === MOOD_CORNER) {
    const mark = f.mood === MOOD_SEARCH ? '?' : '!';
    ctx.save();
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.mood === MOOD_SEARCH ? '#ffe9b0' : '#ff5a3c';
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 4;
    ctx.strokeText(mark, x + f.width / 2, y - 18);
    ctx.fillText(mark, x + f.width / 2, y - 18);
    ctx.restore();
  }
}
