// Screenshot capture for Gobble Run (Node 22 stdlib only).
// Loads each scene from shots.json in Chrome for Testing over CDP and
// saves a JPEG (1280x720, quality 82) to screenshots/.
// Usage: node shots.mjs [--port 8902]
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHROME = join(HERE, '..', '..', 'boltbook', 'browsers', 'chrome', 'linux-156.0.8078.80', 'chrome-linux64', 'chrome');
const PORT = Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 8902);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const shots = JSON.parse(readFileSync(join(HERE, 'shots.json'), 'utf8'));
const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: HERE, stdio: 'ignore' });
await sleep(700);
const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--no-proxy-server',
  '--remote-debugging-port=9223', '--user-data-dir=/tmp/turkey-shots-profile',
  '--window-size=1280,720', 'about:blank',
], { stdio: 'ignore' });

async function getWsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch('http://127.0.0.1:9223/json/version');
      return (await res.json()).webSocketDebuggerUrl;
    } catch { await sleep(250); }
  }
  throw new Error('chrome DevTools did not come up');
}
const ws = new WebSocket(await getWsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let msgId = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
function send(method, params = {}, sessionId) {
  return new Promise((resolve) => {
    const id = ++msgId;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
}

try {
  const created = await send('Target.createTarget', { url: 'about:blank' });
  const attached = await send('Target.attachToTarget', { targetId: created.result.targetId, flatten: true });
  const sessionId = attached.result.sessionId;
  await send('Page.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }, sessionId);
  for (const shot of shots) {
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/${shot.query}` }, sessionId);
    await sleep(1500);
    const cap = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 }, sessionId);
    const buf = Buffer.from(cap.result.data, 'base64');
    writeFileSync(join(HERE, 'screenshots', shot.name), buf);
    console.log(`${shot.name}: ${buf.length} bytes`);
  }
} finally {
  ws.close();
  chrome.kill('SIGKILL');
  server.kill('SIGKILL');
}
console.log('shots done');
