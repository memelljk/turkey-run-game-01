// All drawing: the autumn farm, barn and kitchen backdrops, every
// entity, the HUD and the title / end screens. No assets — every pixel
// is drawn here from the palette in config.js.
import { ESCAPE_DISTANCE, GROUND_Y, PALETTE, STAGES, VIEW } from './config.js';
import { drawTurkey } from './turkey.js';
import { drawFarmer } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

// Clickable buttons, in canvas pixels; main.js reads them for clicks.
export const BUTTONS = {
  start: { x: 380, y: 400, w: 200, h: 56, label: 'START ESCAPE' },
  restart: { x: 380, y: 420, w: 200, h: 56, label: 'RUN AGAIN  (R)' },
  mute: { x: 900, y: 52, w: 44, h: 32, label: '♪' },
};

function stageOf(distance) {
  for (let i = 0; i < STAGES.length; i++) if (distance < STAGES[i].end) return STAGES[i];
  return STAGES[STAGES.length - 1];
}

function drawSky(ctx, stage, time) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, stage.sky);
  g.addColorStop(1, '#f8e3a1');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  // Sun.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(830, 78, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,243,196,0.5)';
  ctx.beginPath();
  ctx.arc(830, 78, 48, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,250,235,0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((time * 12 + i * 340) % (VIEW.width + 200)) - 100;
    const cy = 56 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Falling leaves.
  for (let i = 0; i < 14; i++) {
    const lx = (i * 137 + time * (18 + (i % 3) * 7)) % (VIEW.width + 40) - 20;
    const ly = (i * 53 + time * (26 + (i % 4) * 6)) % 300;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(Math.sin(time * 2 + i) * 0.7);
    ctx.fillStyle = [PALETTE.leafOrange, PALETTE.leafRed, PALETTE.leafYellow][i % 3];
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBackdrop(ctx, stage, distance, time) {
  drawSky(ctx, stage, time);
  const par = (distance * 18) % 240; // parallax offset
  // Distant hills + trees.
  ctx.fillStyle = '#c97e2e';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW.width; x += 60) {
    ctx.lineTo(x, GROUND_Y - 60 - Math.sin((x + par) * 0.02) * 26);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Barn silhouette in the barn stage, kitchen roofline in the kitchen.
  ctx.fillStyle = stage.name === 'Barn' ? '#7a2e1d' : stage.name === 'Kitchen' ? '#5a3a28' : '#8a5a2e';
  const bx = 700 - ((distance * 30) % 900);
  ctx.fillRect(bx, GROUND_Y - 130, 150, 130);
  ctx.beginPath();
  ctx.moveTo(bx - 12, GROUND_Y - 130);
  ctx.lineTo(bx + 75, GROUND_Y - 185);
  ctx.lineTo(bx + 162, GROUND_Y - 130);
  ctx.closePath();
  ctx.fill();
  // Fence posts scrolling past.
  ctx.fillStyle = PALETTE.wood;
  for (let x = -((distance * 60) % 90); x < VIEW.width; x += 90) {
    ctx.fillRect(x, GROUND_Y - 44, 8, 44);
  }
  ctx.fillRect(0, GROUND_Y - 34, VIEW.width, 6);
  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
  // Grass tufts / floorboards.
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 2;
  for (let x = -((distance * 60) % 70); x < VIEW.width; x += 70) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 18);
    ctx.lineTo(x + 10, GROUND_Y + 8);
    ctx.moveTo(x + 14, GROUND_Y + 18);
    ctx.lineTo(x + 22, GROUND_Y + 10);
    ctx.stroke();
  }
}

function drawEntity(ctx, e, time) {
  ctx.save();
  if (e.kind === 'corn') {
    const bobY = Math.sin((e.bobPhase ?? 0)) * 4;
    ctx.translate(e.x + e.w / 2, e.y + e.h / 2 + bobY);
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4a017';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * 5, -11); ctx.lineTo(i * 5, 11); ctx.stroke();
    }
    ctx.fillStyle = '#4e9b47';
    ctx.beginPath();
    ctx.ellipse(0, 13, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'feather') {
    const bobY = Math.sin((e.bobPhase ?? 0) * 1.4) * 5;
    ctx.translate(e.x + e.w / 2, e.y + e.h / 2 + bobY);
    ctx.rotate(Math.sin(time * 2) * 0.3);
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8d5a2b';
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 12); ctx.stroke();
  } else if (e.kind === 'hay') {
    ctx.translate(e.x, e.y);
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.ellipse(e.w / 2, e.h - 6, e.w / 2, e.h / 2, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#b98a1e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(8 + i * 11, e.h - 10);
      ctx.lineTo(4 + i * 12, e.h - 34 - (i % 3) * 6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(46,26,10,0.8)';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE — press H', e.w / 2, -8);
  } else if (e.kind === 'fence') {
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.fillRect(e.x, e.y + 8, e.w, 6);
    ctx.fillRect(e.x, e.y + 30, e.w, 6);
    ctx.fillStyle = '#5d3413';
    ctx.fillRect(e.x + 6, e.y, 5, e.h);
    ctx.fillRect(e.x + e.w - 11, e.y, 5, e.h);
  } else if (e.kind === 'bale') {
    ctx.fillStyle = '#d9a83c';
    ctx.beginPath();
    ctx.arc(e.x + e.w / 2, e.y + e.h / 2, e.h / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a67c1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x + e.w / 2, e.y + e.h / 2, e.h / 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(e.x + e.w / 2, e.y + e.h / 2, e.h / 6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (e.kind === 'crate') {
    ctx.fillStyle = '#9c6b30';
    ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.strokeStyle = '#6e4420';
    ctx.lineWidth = 3;
    ctx.strokeRect(e.x + 1, e.y + 1, e.w - 2, e.h - 2);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + e.w, e.y + e.h);
    ctx.moveTo(e.x + e.w, e.y); ctx.lineTo(e.x, e.y + e.h);
    ctx.stroke();
  } else if (e.kind === 'oven') {
    const glow = 0.5 + Math.sin(time * 5 + (e.heat ?? 0)) * 0.3;
    ctx.fillStyle = PALETTE.oven;
    ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.fillStyle = '#33333a';
    ctx.fillRect(e.x + 8, e.y + 10, e.w - 16, 26);
    ctx.fillStyle = `rgba(255,${Math.floor(90 + glow * 90)},20,${0.5 + glow * 0.4})`;
    ctx.fillRect(e.x + 12, e.y + 14, e.w - 24, 18);
    ctx.fillStyle = PALETTE.steel;
    ctx.fillRect(e.x + 6, e.y + 48, e.w - 12, 5);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(e.x + 14, e.y + 60, 4, 0, Math.PI * 2);
    ctx.arc(e.x + 30, e.y + 60, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', e.x + e.w / 2, e.y - 6);
  } else if (e.kind === 'trap') {
    ctx.fillStyle = '#7a7f88';
    ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.strokeStyle = '#4a4a52';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(e.x + 6 + i * 9, e.y);
      ctx.lineTo(e.x + 10 + i * 9, e.y + e.h);
      ctx.stroke();
    }
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRAP', e.x + e.w / 2, e.y - 4);
  } else if (e.kind === 'knifeFall' || e.kind === 'knifeThrow') {
    ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
    ctx.rotate(e.spin ?? 0);
    ctx.fillStyle = PALETTE.steel;
    ctx.beginPath();
    ctx.moveTo(0, -22); ctx.lineTo(7, -4); ctx.lineTo(4, 18); ctx.lineTo(-4, 18); ctx.lineTo(-7, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3413';
    ctx.fillRect(-4, 16, 8, 8);
  }
  ctx.restore();
}

function drawGate(ctx, distance) {
  // The forest gate: appears as the escape distance approaches.
  const remaining = ESCAPE_DISTANCE - distance;
  if (remaining > 140 || remaining < -20) return;
  const x = VIEW.width - 60 - Math.max(0, remaining) * 2.2;
  ctx.save();
  ctx.fillStyle = '#2e6b34';
  ctx.fillRect(x, GROUND_Y - 150, 14, 150);
  ctx.fillRect(x + 90, GROUND_Y - 150, 14, 150);
  ctx.fillStyle = '#3e8b45';
  ctx.beginPath();
  ctx.arc(x + 52, GROUND_Y - 150, 52, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM', x + 52, GROUND_Y - 168);
  ctx.fillStyle = '#7ddc7d';
  ctx.beginPath();
  ctx.moveTo(x + 52, GROUND_Y - 146);
  ctx.lineTo(x + 52, GROUND_Y - 60);
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, world) {
  const t = world.turkey;
  ctx.save();
  // Top bar.
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, VIEW.width, 46);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${Math.floor(world.score)}`, 16, 30);
  ctx.fillText(`DIST ${Math.floor(world.distance)} m / ${ESCAPE_DISTANCE} m`, 210, 30);
  ctx.textAlign = 'right';
  ctx.fillText(stageOf(world.distance).label, VIEW.width - 70, 30);
  // Lives as hearts.
  ctx.font = '20px Georgia, serif';
  let hearts = '';
  for (let i = 0; i < 3; i++) hearts += i < t.lives ? '♥' : '♡';
  ctx.fillStyle = '#ff6b5e';
  ctx.fillText(hearts, 470, 30);
  ctx.restore();

  // Farmer proximity bar (bottom left) + boost timer.
  ctx.save();
  ctx.fillStyle = 'rgba(46,26,10,0.72)';
  ctx.fillRect(16, VIEW.height - 34, 220, 20);
  const closeness = 1 - Math.min(1, Math.max(0, world.farmer.gap / 260));
  ctx.fillStyle = closeness > 0.66 ? PALETTE.danger : closeness > 0.33 ? '#f39c12' : PALETTE.safe;
  ctx.fillRect(18, VIEW.height - 32, 216 * closeness, 16);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(world.farmer.mood === 'search' ? 'FARMER IS SEARCHING…' : 'FARMER', 16, VIEW.height - 40);
  if (world.featherBoost > 0) {
    ctx.fillStyle = '#f1c40f';
    ctx.fillText(`FEATHER BOOST ${world.featherBoost.toFixed(1)}s`, 250, VIEW.height - 18);
  }
  if (t.hidden) {
    ctx.fillStyle = '#7ddc7d';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText('HIDDEN IN THE HAY — hold H, stay still…', 250, VIEW.height - 40);
  }
  ctx.restore();

  // Mute button (top right) during play.
  ctx.save();
  ctx.fillStyle = 'rgba(46,26,10,0.72)';
  ctx.beginPath();
  ctx.roundRect(900, 52, 44, 32, 6);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('♪', 922, 74);
  ctx.restore();

  // Stage message banner.
  if (world.messageTimer > 0 && world.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.messageTimer);
    ctx.fillStyle = 'rgba(46,26,10,0.8)';
    ctx.fillRect(230, 60, 500, 36);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, 480, 84);
    ctx.restore();
  }
}

function drawButton(ctx, b, hover) {
  ctx.save();
  ctx.fillStyle = hover ? '#e67e22' : '#c0392b';
  ctx.strokeStyle = '#ffe9b0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + 35);
  ctx.restore();
}

export function drawWorld(ctx, world, time) {
  const stage = stageOf(world.distance);
  drawBackdrop(ctx, stage, world.distance, time);
  drawGate(ctx, world.distance);
  for (const e of world.entities) drawEntity(ctx, e, time);
  const t = world.turkey;
  if (t.hidden) {
    // Only a tail-feather tuft pokes out of the haystack.
    ctx.save();
    ctx.fillStyle = '#5d3a1a';
    ctx.beginPath();
    ctx.ellipse(t.x + t.width / 2, GROUND_Y - 52, 12, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(t.x + t.width / 2 + 4, GROUND_Y - 58, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    drawTurkey(ctx, t, time);
  }
  drawFarmer(ctx, world.farmer, t.x);
  drawHud(ctx, world);
}

export function drawTitle(ctx, world, time, hoverButton) {
  drawWorld(ctx, world, time);
  ctx.save();
  ctx.fillStyle = 'rgba(30,16,4,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7c873';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.strokeStyle = 'rgba(60,20,0,0.8)';
  ctx.lineWidth = 8;
  ctx.strokeText('GOBBLE RUN', 480, 150);
  ctx.fillText('GOBBLE RUN', 480, 150);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('A Thanksgiving Escape', 480, 190);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('The farmer is coming for dinner — run the farmyard, the barn and the kitchen,', 480, 240);
  ctx.fillText('dodge ovens and carving knives, grab corn, and hide in the haystacks to reach the forest.', 480, 266);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#7ddc7d';
  ctx.fillText('← → / A D move   ↑ / SPACE jump   SHIFT sprint   H hide in hay   R restart', 480, 310);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('3 lives. Reach 1000 m to escape. Don’t let the farmer catch you!', 480, 340);
  drawButton(ctx, BUTTONS.start, hoverButton === 'start');
  ctx.fillStyle = 'rgba(255,233,176,0.85)';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('or press any key to start', 480, 480);
  ctx.restore();
}

export function drawEnd(ctx, world, hoverButton) {
  drawWorld(ctx, world, 0);
  ctx.save();
  ctx.fillStyle = world.escaped ? 'rgba(20,60,25,0.72)' : 'rgba(60,10,5,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (world.escaped) {
    ctx.fillStyle = '#7ddc7d';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText('YOU ESCAPED!', 480, 170);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('The turkey lives to gobble another day. Happy Thanksgiving!', 480, 212);
  } else {
    ctx.fillStyle = '#ff8a70';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText('CAUGHT!', 480, 170);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('The farmer got you — Thanksgiving dinner is served. Ouch.', 480, 212);
  }
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`FINAL SCORE  ${Math.floor(world.score)}`, 480, 280);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`Distance reached: ${Math.floor(world.distance)} m of ${ESCAPE_DISTANCE} m`, 480, 314);
  ctx.fillText(`Stage reached: ${stageOf(world.distance).name}`, 480, 342);
  drawButton(ctx, BUTTONS.restart, hoverButton === 'restart');
  ctx.fillStyle = 'rgba(255,233,176,0.85)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('or press R to run again', 480, 500);
  ctx.restore();
}
