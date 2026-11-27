// Synthesised sound: every effect is built with WebAudio oscillators,
// so the game ships no audio files at all. All calls are safe before
// the first user gesture — the context resumes lazily on unlock().
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') void c.resume();
    },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    // A two-note gobble: the turkey's signature.
    gobble() {
      tone(420, 0.09, 'square', 0.5, 260);
      tone(520, 0.11, 'square', 0.45, 300, 0.1);
      tone(380, 0.12, 'square', 0.4, 220, 0.22);
    },
    step() { tone(140, 0.05, 'triangle', 0.18, 90); },
    whoosh() { tone(900, 0.14, 'sine', 0.16, 220); },
    jump() { tone(300, 0.16, 'sine', 0.35, 620); },
    pickup() { tone(660, 0.09, 'sine', 0.4, 880); tone(990, 0.12, 'sine', 0.3, 1320, 0.07); },
    boost() { tone(500, 0.22, 'sawtooth', 0.22, 1100); },
    thud() { tone(110, 0.18, 'triangle', 0.6, 55); },
    // Rising alarm while the farmer has spotted the turkey.
    alarm() { tone(740, 0.14, 'square', 0.3, 740); tone(940, 0.14, 'square', 0.3, 940, 0.16); },
    hide() { tone(500, 0.2, 'sine', 0.25, 240); },
    stageClear() { [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.35, f, i * 0.11)); },
    // Victory jingle on escape.
    escapeJingle() {
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.38, f, i * 0.13));
    },
    caughtSting() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'sawtooth', 0.3, f * 0.9, i * 0.15)); },
  };
}
