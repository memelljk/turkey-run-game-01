// Gobble Run — configuration: canvas, stages, tuning knobs in one place.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 452;
export const STEP = 1 / 60;

// How far (metres) each stage runs before the next one begins.
export const STAGES = [
  { name: 'Farmyard', start: 0, end: 300, sky: '#f7c873', ground: '#b5773a', label: 'STAGE 1 · FARMYARD' },
  { name: 'Barn', start: 300, end: 650, sky: '#e8a34c', ground: '#8a5a2e', label: 'STAGE 2 · THE BARN' },
  { name: 'Kitchen', start: 650, end: 1000, sky: '#d97b3f', ground: '#6e3f22', label: 'STAGE 3 · THE KITCHEN' },
];
export const ESCAPE_DISTANCE = 1000; // reaching the forest gate wins
// At base run speed the escape takes ~100 s; sprinting cuts it to ~70 s.
export const METRES_PER_PX = 0.055;

export const TURKEY = {
  x: 220, width: 46, height: 52,
  runSpeed: 175, sprintSpeed: 245, backSpeed: 90,
  jumpSpeed: 700, gravity: 1300,
  maxLives: 3, invulnSeconds: 1.6,
};

export const FARMER = {
  width: 58, height: 92,
  // Gap (px) behind the turkey where each AI mood kicks in.
  patrolGap: 190, chaseGap: 120, cornerGap: 46,
  patrolSpeed: 150, searchSpeed: 100, chaseSpeed: 200, cornerSpeed: 250,
  // Gap drift per second: negative closes in, positive pulls away.
  driftPatrol: -6, driftChase: -6,
};

// Scoring and pickups.
export const SCORE = { corn: 25, feather: 15, metre: 1, stageBonus: 200, escapeBonus: 500 };
export const HAZARD = { knifeFallSpeed: 300, knifeThrowSpeed: 300 };

// Spawn pacing per stage (seconds between spawns, shrinking as stages get harder).
export const SPAWN = [
  { hazard: 2.3, corn: 1.1, feather: 7.0, hay: 9.0 },
  { hazard: 1.8, corn: 1.0, feather: 6.0, hay: 8.0 },
  { hazard: 1.4, corn: 0.9, feather: 5.0, hay: 7.0 },
];

// Autumn palette, shared by every drawing routine.
export const PALETTE = {
  skyTop: '#f9d976', skyBottom: '#f39c4d',
  leafOrange: '#e67e22', leafRed: '#c0392b', leafYellow: '#f1c40f',
  turkeyBody: '#8d5a2b', turkeyWing: '#6e4420', turkeyHead: '#a06a35',
  wattle: '#c0392b', beak: '#f39c12', feather: '#5d3a1a',
  farmerShirt: '#3e6fb0', farmerOveralls: '#2c4a6e', farmerHat: '#d9b23c', farmerSkin: '#f0c08c',
  hay: '#e8c15a', corn: '#f7d038', wood: '#7a4a21', oven: '#4a4a52', steel: '#c8ccd4',
  hudBg: 'rgba(46,26,10,0.72)', hudText: '#ffe9b0', danger: '#ff5a3c', safe: '#7ddc7d',
};
