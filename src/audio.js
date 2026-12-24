// All sound is synthesised here, music included. Browsers keep it silent until the first tap.
export const sound = { on: 1 };
export const hush = () => ac?.suspend();
let ac,
  mst,
  mus,
  nb,
  step = 0,
  nxt = 0;
const jit = () => 1 + (Math.random() - 0.5) * 0.05;
export function wake() {
  if (!sound.on) return;
  try {
    if (!ac) {
      ac = new AudioContext();
      mst = ac.createDynamicsCompressor();
      mst.connect(ac.destination);
      mus = ac.createGain();
      mus.gain.value = 0.55;
      mus.connect(mst);
      nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume();
  } catch {}
}
const play = (f, t, d, type, v, to, f2) => {
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(g).connect(to);
  o.start(t);
  o.stop(t + d + 0.02);
};
const hiss = (t, d, v, f, q, to, f2) => {
  const b = ac.createBufferSource(),
    l = ac.createBiquadFilter(),
    g = ac.createGain();
  b.buffer = nb;
  b.loop = true;
  l.type = 'bandpass';
  l.Q.value = q;
  l.frequency.setValueAtTime(f, t);
  if (f2) l.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  b.connect(l).connect(g).connect(to);
  b.start(t, Math.random() * 0.5);
  b.stop(t + d + 0.02);
};
const live = () => {
  if (!sound.on || !ac) return false;
  return ac.state === 'running';
};
export const tone = (f, at, d, type = 'triangle', v = 0.12) => {
  if (live()) play(f * jit(), ac.currentTime + at, d, type, v, mst);
};
export const horn = () => {
  wake();
  for (const t of [0, 0.16]) {
    tone(415, t, 0.13, 'square', 0.045);
    tone(523, t, 0.13, 'square', 0.045);
  }
};
/* the dancehall air horn, with the record spinning back under it */
export const forward = () => {
  wake();
  if (!live()) return;
  const t = ac.currentTime;
  hiss(t, 0.5, 0.2, 3200, 2, mst, 300);
  for (const [at, d] of [
    [0.05, 0.13],
    [0.22, 0.13],
    [0.39, 0.62],
  ])
    for (const f of [440, 554, 659]) play(f, t + at, d, 'sawtooth', 0.045, mst, f * 0.94);
};
export const ding = (k) =>
  [523, 659, 784, 1047, 1319].slice(0, k + 1).forEach((f, i) => {
    tone(f, i * 0.07, 0.35);
    tone(f * 2, i * 0.07, 0.18, 'sine', 0.04);
  });
export const buzz = () => {
  if (live()) {
    play(170, ac.currentTime, 0.22, 'sawtooth', 0.07, mst, 85);
  }
};
export const thud = (v = 0.4) => {
  if (live()) {
    play(150, ac.currentTime, 0.2, 'sine', v, mst, 42);
    hiss(ac.currentTime, 0.07, v * 0.4, 900, 0.8, mst);
  }
};
export const whoosh = () => {
  if (live()) hiss(ac.currentTime, 1.5, 0.16, 260, 1.1, mst, 1500);
};
export const tap = () => {
  if (live()) hiss(ac.currentTime, 0.035, 0.12, 2400 * jit(), 3, mst);
};
export const clink = (k) => {
  if (live()) {
    const f = 1250 * Math.pow(1.045, k);
    play(f, ac.currentTime, 0.11, 'sine', 0.05, mst);
    play(f * 1.5, ac.currentTime + 0.03, 0.12, 'sine', 0.035, mst);
  }
};
/* a small one-drop riddim, played by the page itself */
const CH = [
    [261.6, 329.6, 392],
    [220, 261.6, 329.6],
    [174.6, 220, 261.6],
    [196, 246.9, 293.7],
  ],
  BS = [
    [0, 1],
    [3, 1],
    [6, 1.5],
    [10, 2],
    [12, 1.5],
    [14, 1],
  ];
setInterval(() => {
  if (!live() || document.hidden) return;
  const sd = 60 / 86 / 4;
  if (nxt < ac.currentTime) nxt = ac.currentTime + 0.05;
  while (nxt < ac.currentTime + 0.32) {
    const k = step % 16,
      b = CH[(step >> 4) % 4],
      t = nxt + (k % 2 ? sd * 0.12 : 0);
    if (k % 4 === 2) {
      b.forEach((f) => play(f * 2, t, 0.09, 'square', 0.018, mus));
      hiss(t, 0.04, 0.03, 1800, 1, mus);
    }
    const n = BS.find((x) => x[0] === k);
    if (n) play(((b[0] / 2) * n[1]) / (b[0] > 240 ? 2 : 1), t, 0.3, 'triangle', 0.26, mus);
    if (k === 8) {
      play(120, t, 0.2, 'sine', 0.4, mus, 44);
      hiss(t, 0.06, 0.1, 1700, 2, mus);
    }
    if (k % 2 === 0) hiss(t, 0.03, k % 4 === 2 ? 0.05 : 0.025, 7500, 1.5, mus);
    step++;
    nxt += sd;
  }
}, 90);
document.addEventListener('visibilitychange', () => {
  if (ac) document.hidden ? ac.suspend() : sound.on && ac.resume();
});
