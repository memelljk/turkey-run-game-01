// Headless playtest for Gobble Run (Node 22 stdlib only).
// Drives Chrome for Testing over CDP and checks the real game in a real
// browser: title, start, movement, jump, farmer chase, hits, hiding,
// escape, caught, restart, shot modes, console errors and network.
// Usage: node playtest.mjs [--port 8901]
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHROME = join(HERE, '..', '..', 'boltbook', 'browsers', 'chrome', 'linux-156.0.8078.80', 'chrome-linux64', 'chrome');
const PORT = Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 8901);
const PROFILE = '/tmp/turkey-playtest-profile';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

// ---- serve game/ -------------------------------------------------------
const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: HERE, stdio: 'ignore' });
await sleep(700);

// ---- launch chrome ------------------------------------------------------
const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--no-proxy-server',
  `--remote-debugging-port=9222`, `--user-data-dir=${PROFILE}`,
  '--window-size=1280,720', '--autoplay-policy=no-user-gesture-required',
  'about:blank',
], { stdio: 'ignore' });

async function getWsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch('http://127.0.0.1:9222/json/version');
      const j = await res.json();
      return j.webSocketDebuggerUrl;
    } catch { await sleep(250); }
  }
  throw new Error('chrome DevTools did not come up');
}

const ws = new WebSocket(await getWsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let msgId = 0;
const pending = new Map();
const consoleErrors = [];
const badRequests = [];
const networkUrls = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') consoleErrors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 300));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push(m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
  if (m.method === 'Network.loadingFailed') badRequests.push(`${m.params.errorText}`);
  if (m.method === 'Network.requestWillBeSent') {
    networkUrls.push(m.params.request.url);
    if (!m.params.request.url.startsWith(`http://127.0.0.1:${PORT}`) && !m.params.request.url.startsWith('data:')) {
      badRequests.push(`external request: ${m.params.request.url}`);
    }
  }
};
function send(method, params = {}, sessionId) {
  return new Promise((resolve) => {
    const id = ++msgId;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
}
async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.text || 'exception' };
  return { value: r.result?.result?.value };
}

const created = await send('Target.createTarget', { url: 'about:blank' });
const attached = await send('Target.attachToTarget', { targetId: created.result.targetId, flatten: true });
const sessionId = attached.result.sessionId;
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Network.enable', {}, sessionId);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }, sessionId);

async function navigate(url) {
  await send('Page.navigate', { url }, sessionId);
  await sleep(1200);
}

try {
  // 1–4: load + title + hooks + title screen.
  await navigate(`http://127.0.0.1:${PORT}/`);
  let r = await evalJs('document.title');
  check('title shows Gobble Run', r.value?.includes('Gobble Run'), String(r.value));
  r = await evalJs('typeof window.__game');
  check('playtest hook __game exists', r.value === 'object', String(r.value));
  r = await evalJs('window.__game.screen');
  check('initial screen is title', r.value === 'title', String(r.value));
  r = await evalJs('document.querySelector("canvas") !== null && document.querySelector("#status") !== null');
  check('canvas + aria status present', r.value === true);

  // 5: start via the Start button click (real mouse event).
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 640, y: 571, button: 'left', clickCount: 1 }, sessionId);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 640, y: 571, button: 'left', clickCount: 1 }, sessionId);
  await sleep(400);
  r = await evalJs('window.__game.screen');
  check('clicking START ESCAPE begins play', r.value === 'play', String(r.value));

  // 6: turkey runs — distance grows.
  r = await evalJs('window.__game.world.distance');
  const d0 = r.value;
  await sleep(1000);
  r = await evalJs('window.__game.world.distance');
  check('turkey runs: distance increases', r.value > d0, `${d0?.toFixed(1)} -> ${r.value?.toFixed(1)} m`);

  // 7: jump lifts the turkey off the ground.
  await evalJs('window.__game.input.jump = true');
  await sleep(220);
  r = await evalJs('window.__game.world.turkey.y');
  const jumpY = r.value;
  await evalJs('window.__game.input.jump = false');
  check('jump lifts the turkey', jumpY < 400, `y=${jumpY}`);

  // 8: farmer mood reacts when the gap closes (chase/corner).
  await evalJs('window.__game.world.farmer.gap = 40');
  await sleep(400);
  r = await evalJs('window.__game.world.farmer.mood');
  check('farmer chases when close', r.value === 'chase' || r.value === 'corner', String(r.value));

  // 9: collision costs a life.
  r = await evalJs('window.__game.world.turkey.lives');
  const lives0 = r.value;
  await evalJs(`(() => { const w = window.__game.world; w.turkey.invuln = 0; w.farmer.gap = 200; w.entities.push({kind:'fence',x:w.turkey.x+10,y:w.turkey.y,w:50,h:50,vy:0,vx:0,active:true}); return 1; })()`);
  await sleep(400);
  r = await evalJs('window.__game.world.turkey.lives');
  check('hazard hit costs one life', r.value === lives0 - 1, `${lives0} -> ${r.value}`);

  // 10: hiding in a haystack works.
  await evalJs(`(() => { const w = window.__game.world; w.turkey.invuln = 0; w.farmer.gap = 200; w.entities.push({kind:'hay',x:w.turkey.x-10,y:452-58,w:84,h:58,vy:0,vx:0,active:true}); return 1; })()`);
  await evalJs('window.__game.input.hide = true');
  await sleep(400);
  r = await evalJs('window.__game.world.turkey.hidden');
  const hidden = r.value === true;
  await evalJs('window.__game.input.hide = false');
  await sleep(200);
  check('H near haystack hides the turkey', hidden, `hidden=${hidden}`);

  // 11: reaching the gate escapes.
  await evalJs('window.__game.world.farmer.gap = 200; window.__game.world.distance = 999.5');
  await sleep(600);
  r = await evalJs('({s: window.__game.screen, e: window.__game.world.escaped})');
  check('reaching 1000 m shows YOU ESCAPED', r.value?.s === 'end' && r.value?.e === true, JSON.stringify(r.value));

  // 12: restart from the end screen resets the run.
  await evalJs('window.__game.start()');
  await sleep(300);
  r = await evalJs('({s: window.__game.screen, l: window.__game.world.turkey.lives, d: window.__game.world.distance})');
  check('restart resets lives + distance', r.value?.s === 'play' && r.value?.l === 3 && r.value?.d < 15, JSON.stringify(r.value));

  // 13: farmer catch shows CAUGHT.
  await evalJs('window.__game.world.farmer.gap = 0');
  await sleep(600);
  r = await evalJs('({s: window.__game.screen, c: window.__game.world.caught})');
  check('farmer catch shows CAUGHT end screen', r.value?.s === 'end' && r.value?.c === true, JSON.stringify(r.value));

  // 14: R key restarts from the end screen.
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'r', code: 'KeyR', windowsVirtualKeyCode: 82 }, sessionId);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'r', code: 'KeyR', windowsVirtualKeyCode: 82 }, sessionId);
  await sleep(400);
  r = await evalJs('window.__game.screen');
  check('R key restarts the game', r.value === 'play', String(r.value));

  // 15: audio API exists and gobble does not throw.
  r = await evalJs(`(() => { try { window.__game.audio.gobble(); window.__game.audio.escapeJingle(); return 'ok'; } catch (e) { return 'err:' + e.message; } })()`);
  check('synth audio calls do not throw', r.value === 'ok', String(r.value));

  // 16–19: deterministic shot modes.
  for (const [shot, wantScreen, wantFlag] of [
    ['start', 'title', null], ['play', 'play', null],
    ['end', 'end', 'escaped'], ['caught', 'end', 'caught'],
  ]) {
    await navigate(`http://127.0.0.1:${PORT}/?shot=${shot}&seed=7`);
    r = await evalJs('({s: window.__game.screen, e: window.__game.world.escaped, c: window.__game.world.caught})');
    const ok = r.value?.s === wantScreen && (wantFlag === null || r.value?.[wantFlag === 'escaped' ? 'e' : 'c'] === true);
    check(`?shot=${shot} renders ${wantScreen}${wantFlag ? ` (${wantFlag})` : ''}`, ok, JSON.stringify(r.value));
  }

  // 20–21: no console errors, no external requests.
  check('no console errors / exceptions', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 200));
  check('no network requests outside localhost', badRequests.length === 0, badRequests.join(' | ').slice(0, 200));
} finally {
  const passed = results.filter((x) => x.ok).length;
  console.log(`\nPLAYTEST: ${passed}/${results.length} checks passed`);
  writeFileSync(join(HERE, 'playtest-results.json'), JSON.stringify({ passed, total: results.length, results, consoleErrors, badRequests }, null, 2));
  ws.close();
  chrome.kill('SIGKILL');
  server.kill('SIGKILL');
  process.exit(passed === results.length ? 0 : 1);
}
