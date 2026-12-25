// The game itself: state, the moving world, and the screens.
import { match } from './match.js';
import { pickDaily, dayNumber, untilNext, isoDay } from './daily.js';
import { CONFIG } from './config.js';
import { online, send, apply, fetchLive, fetchBoard } from './cloud.js';
import { account } from './account.js';
import { FRUIT, fruitSvg } from './fruit.js';
import { stampSvg, drawStamp, tally } from './passport.js';
import { PAY, SECS, ROUTES, TIERS, CODES, MARK } from './rules.js';
import { sound, hush, wake, tone, horn, ding, buzz, thud, whoosh, tap, clink, forward } from './audio.js';
import {
  c,
  useContext,
  pose,
  sky,
  mixc,
  box,
  cir,
  pa,
  rr,
  at,
  h1,
  palm,
  hut,
  M,
  jet,
  FOLK,
  person,
  taxi,
} from './art.js';

const $ = (i) => document.getElementById(i),
  money = (n) => '$' + n.toLocaleString('en-US');
// Share the address the player is on, unless this is a preview or an offline copy.
const SITE =
  /^https:/.test(location.href) && window.top === window && !/claude/.test(location.host) ? location.host : CONFIG.SITE;
const today = () => dayNumber();
let route = null;
const routeOf = (day, guest) => {
  if (route?.day !== day || route.guest !== guest) route = { day, guest, ...pickDaily(day, guest) };
  return route;
};
const ask = (n) => routeOf(S.day, S.guest).questions[n];
const dateOf = (day) =>
  new Date(day * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const wait = () => {
  const m = Math.ceil(untilNext() / 6e4);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
};
/* Today's one run, kept on this device so it can be resumed but not replayed. */
const todaysRun = () => {
  const s = load('run', null);
  return s?.v === 5 && s.day === today() ? s : null;
};
const load = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem('yr-' + k)) ?? d;
    } catch {
      return d;
    }
  },
  save = (k, v) => {
    try {
      localStorage.setItem('yr-' + k, JSON.stringify(v));
    } catch {}
  };

const still = matchMedia('(prefers-reduced-motion:reduce)'),
  touch = matchMedia('(pointer:coarse)');
let S = { view: 'home' },
  last = 0,
  busy = 0,
  snd = (sound.on = load('snd', 1)),
  shown = 0;
const crew = (n) => S.log[n]?.[0]?.[1] || 0;
const sum = () => S.log.reduce((t, l) => t + l.reduce((a, i) => a + PAY[i[1]], 0), 0);
const places = () => ROUTES[S.route].stops;
const marks = () => [...MARK[S.route || 0], 'air'];
const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

/* ---------- the world, drawn on canvas ---------- */
const cv = $('cv'),
  GAP = 1500;
useContext(cv.getContext('2d', { alpha: false }));
let W = 0,
  H = 0,
  u = 1,
  B = 0,
  carX = 0,
  u0 = 1,
  B0 = 0,
  carX0 = 0,
  snap = 1,
  cam = 0,
  tw = null,
  fxs = [],
  board = [],
  plane = 0,
  heads = 0,
  T = 0.5;
let vt = 1,
  freeze = 0,
  trauma = 0,
  ray = 0,
  zoom = 0,
  cheer = 0,
  drop = 0,
  rewind = 0,
  nope = 0,
  gone = 0,
  cold = 0,
  coldN = 0,
  offX = 0,
  lv = 0,
  pit = 0,
  pv = 0,
  sy = 0,
  sv = 0;
const kick = (v) => {
    if (!still.matches) sv += v;
  },
  shake = (a) => {
    if (!still.matches) trauma = Math.min(1, trauma + a);
  },
  stop = (ms) => {
    if (!still.matches) freeze = performance.now() + ms;
  },
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ease = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
function ridge(par, y, amp, col, k) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(0, B);
  for (let x = 0; x <= W + 10; x += 10) {
    const w = (x / u + cam * par) * 0.01 * k;
    c.lineTo(x, y - amp * u * (0.5 + 0.28 * Math.sin(w) + 0.16 * Math.sin(w * 2.3 + 1) + 0.07 * Math.sin(w * 5.1 + 2)));
  }
  c.lineTo(W + 10, B);
  c.fill();
}
function size() {
  const r = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth;
  H = innerHeight;
  cv.width = W * r;
  cv.height = H * r;
  c.setTransform(r, 0, 0, r, 0, 0);
  const f = $('fx');
  f.width = W * r;
  f.height = H * r;
  f.getContext('2d').setTransform(r, 0, 0, r, 0, 0);
  const pl = S.view === 'play',
    d = $(pl ? 'play' : 'home'),
    sb = $('say').getBoundingClientRect();
  B0 = S.view === 'end' ? document.querySelector('.pass').offsetTop + 16 : d.offsetTop + 8;
  const top = pl
    ? sb.height
      ? $('say').offsetTop + $('say').offsetHeight
      : H * 0.3
    : S.view === 'end'
      ? $('eh').offsetTop + $('eh').offsetHeight
      : $('title').offsetTop + $('title').offsetHeight;
  u0 = Math.max(0.62, Math.min(W / 385, (B0 - top) / (pl ? 165 : 135), 1.75));
  carX0 = pl ? (W < 520 ? 8 * u0 : W / 2 - 210 * u0) : W / 2 - 120 * u0;
  if (sb.width) $('say').style.setProperty('--tx', clamp(carX0 + 262 * u0 - sb.left, 24, sb.width - 44) + 'px');
  if (snap || still.matches) {
    u = u0;
    B = B0;
    carX = carX0;
    snap = 0;
  }
}
let pt = 0,
  vel = 0;
/* What's on the roof: one fruit for each right answer so far. The newest one drops in. */
function load8(ms) {
  if (S.view === 'home')
    return [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ];
  const at = S.log.map((l, i) => [l[0]?.[1] ?? 0, i]).filter((x) => x[0]);
  return at.map(([r, i]) => {
    const k = drop && i === S.n && !still.matches ? clamp((ms - drop) / 560, 0, 1) : 1;
    return [r, k < 0.7 ? 150 * (1 - (k / 0.7) ** 2) : 12 * Math.sin(((k - 0.7) / 0.3) * Math.PI)];
  });
}
function frame(real) {
  requestAnimationFrame(frame);
  const rd = clamp((real - pt) / 1000, 0, 0.1);
  pt = real;
  if (document.hidden) return;
  const dt = rd * (real < freeze ? 0.04 : 1);
  vt += dt * 1000;
  const ms = vt,
    t = still.matches ? 0 : ms / 1000;
  const m = 1 - Math.exp(-rd * 9);
  u += (u0 - u) * m;
  carX += (carX0 - carX) * m;
  B += (B0 - B) * m;
  trauma = Math.max(0, trauma - rd * 1.5);
  ray = Math.max(0, ray - rd * 0.8);
  zoom += (0 - zoom) * (1 - Math.exp(-rd * 4.5));
  const c0 = cam;
  if (S.view === 'home') {
    if (cold) opening(ms);
    else {
      if (!still.matches) cam += dt * 150 * (roll = Math.min(1, roll + dt));
      T = 0.55;
    }
  } else if (tw) {
    const k = clamp((ms - tw.s) / tw.d, 0, 1),
      e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    cam = tw.a + (tw.b - tw.a) * e;
    if (k === 1) {
      const f = tw.f;
      tw = null;
      f();
    }
  }
  if (rewind && !tw && S.view === 'play') {
    const k = clamp((ms - rewind) / 950, 0, 1);
    cam = S.n * GAP - 420 * Math.sin(k * Math.PI) ** 2;
    if (k === 1) rewind = 0;
  }
  if (S.view !== 'home') T = clamp(cam / (8 * GAP), 0, 1);
  vel = (cam - c0) / Math.max(dt, 0.001);
  if (dt > 0.002 && !still.matches) {
    const acc = (vel - lv) / dt;
    lv = vel;
    const tg = clamp(-acc * 7e-6, -0.05, 0.05);
    for (let i = 0; i < 4; i++) {
      const h = dt / 4;
      pv += ((tg - pit) * 260 - pv * 13) * h;
      pit += pv * h;
      sv += (-sy * 420 - sv * 14) * h;
      sy += sv * h;
    }
    pit = clamp(pit, -0.09, 0.09);
    sy = clamp(sy, -9, 11);
    pose.pit = pit;
    pose.sy = sy;
  }
  c.save();
  {
    const q = trauma * trauma,
      cx = carX + 120 * u,
      cy = B - 60 * u,
      z = 1 + zoom + q * 0.05;
    c.translate(cx + Math.sin(real * 0.061) * 11 * q, cy + Math.sin(real * 0.047 + 2) * 9 * q);
    c.rotate(Math.sin(real * 0.039) * 0.016 * q);
    c.scale(z, z);
    c.translate(-cx, -cy);
  }
  const P = sky(T),
    night = T > 0.68,
    G = B - 58 * u,
    Z = G - 46 * u;
  const g = c.createLinearGradient(0, 0, 0, Z);
  g.addColorStop(0, P[1]);
  g.addColorStop(1, P[2]);
  box(0, 0, W, H, g);
  if (T > 0.7) {
    c.globalAlpha = (T - 0.7) / 0.3;
    for (let i = 0; i < 60; i++) cir(h1(i) * W, h1(i + 99) * Z * 0.8, h1(i + 7) * 1.5 + 0.5, '#fff');
    cir(W * 0.8, Z * 0.3, 24 * u, '#fff6d5');
    cir(W * 0.8 + 9 * u, Z * 0.3 - 5 * u, 21 * u, P[1]);
    c.globalAlpha = 1;
  }
  if (T < 0.86) {
    const sy = Z - Z * 0.72 * Math.sin(Math.PI * Math.min(1, 0.18 + T * 0.98)),
      sx = W * (0.2 + T * 0.62);
    c.globalAlpha = 0.25;
    cir(sx, sy, 52 * u, '#fff3c4');
    c.globalAlpha = 1;
    cir(sx, sy, 34 * u, T > 0.45 ? '#fff0b8' : '#fffbe0');
  }
  c.globalAlpha = T > 0.7 ? 0.22 : 0.85;
  for (let i = 0; i < 5; i++) {
    const cw = W + 260 * u,
      x = ((((h1(i + 3) * cw + i * 170 - cam * 0.05 * u - t * 5) % cw) + cw) % cw) - 130 * u,
      y = Z * (0.12 + 0.1 * i),
      s = u * (0.6 + h1(i) * 0.6);
    at(x, y, s, () => {
      pa('M-18 20Q-34 18-32 4-28-12-10-12-4-36 20-36 42-36 48-18 74-20 76 2 78 18 62 20z', '#fff');
    });
  }
  c.globalAlpha = 1;
  ridge(0.06, Z + 6 * u, 150, P[3], 0.9);
  ridge(0.12, Z + 8 * u, 92, P[4], 1.5);
  box(0, Z, W, G - Z, P[6]);
  c.globalAlpha = 0.4;
  for (let i = 0; i < 16; i++) {
    const w = W + 80,
      x = ((((h1(i) * w - cam * 0.2 * u + Math.sin(t + i) * 8) % w) + w) % w) - 40;
    rr(x, Z + 5 + h1(i + 40) * (G - Z) * 0.6, (16 + h1(i + 8) * 34) * u, 2.5 * u, 2, '#fff');
  }
  c.globalAlpha = 1;
  {
    const w = W + 400 * u,
      x = ((((W * 0.7 - cam * 0.16 * u) % w) + w) % w) - 200 * u;
    at(x, Z + 7 * u, u * 0.55, () => {
      pa('M-90-14H96L80 8H-78z', '#fff');
      box(-66, -32, 118, 18, '#fff');
      box(-52, -46, 86, 14, '#e8eef2');
      pa('M8-46h18l-4-20H10z', '#dd2035');
      for (let i = 0; i < 10; i++) box(-60 + i * 11, -27, 6, 5, '#28475c');
    });
  }
  if (ray > 0) {
    const cx = carX + 110 * u,
      cy = G - 20 * u;
    c.save();
    c.globalAlpha = Math.min(0.75, ray);
    c.fillStyle = '#ffe98a';
    c.translate(cx, cy);
    c.rotate(t * 0.5);
    for (let i = 0; i < 14; i++) {
      c.rotate(Math.PI / 7);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(W + H, -(W + H) * 0.11);
      c.lineTo(W + H, (W + H) * 0.11);
      c.fill();
    }
    c.restore();
  }
  if (T < 0.72)
    for (let i = 0; i < 5; i++) {
      const w = W + 200,
        x = ((((i * 61 + t * (26 + i * 4) - cam * 0.03 * u) % w) + w) % w) - 60,
        y = Z * (0.42 + 0.07 * i) + Math.sin(t + i) * 6,
        f = Math.sin(t * 7 + i * 2) * 5;
      c.strokeStyle = '#22344acc';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x - 9, y - f);
      c.quadraticCurveTo(x - 3, y - 3, x, y);
      c.quadraticCurveTo(x + 3, y - 3, x + 9, y - f);
      c.stroke();
    }
  c.fillStyle = P[5];
  c.beginPath();
  c.moveTo(0, G + 2);
  for (let x = 0; x <= W + 12; x += 12)
    c.lineTo(x, G - (17 + 7 * Math.sin((x / u + cam * 0.8) * 0.013) + 4 * Math.sin((x / u + cam * 0.8) * 0.031)) * u);
  c.lineTo(W + 12, G + 2);
  c.fill();
  const X = (w) => carX + (w - cam) * u,
    ms2 = S.view === 'home' ? null : marks();
  const i0 = Math.floor((cam - carX / u - 200) / 130),
    i1 = Math.ceil((cam + W / u + 200) / 130);
  for (let i = i0; i <= i1; i++) {
    const w = i * 130,
      r = h1(i),
      near = ms2 && Math.abs(w - Math.round(w / GAP) * GAP - 190) < 330;
    if (near) continue;
    at(X(w), G + 2 * u, u * (0.8 + h1(i + 5) * 0.35), () =>
      r < 0.5
        ? palm(Math.sin(t * 1.3 + i) * 0.04)
        : r < 0.82
          ? hut(
              ['#ff8a5c', '#4cc3d9', '#ffd35c', '#f08bb4', '#8fd18a'][Math.floor(h1(i + 2) * 5)],
              ['#b43b2b', '#28707f', '#7a4f7d'][Math.floor(h1(i + 4) * 3)],
              night,
            )
          : (cir(-20, -16, 22, '#2c8a4a'), cir(8, -24, 26, '#37a05a'), cir(30, -12, 18, '#2c8a4a')),
    );
  }
  if (ms2)
    ms2.forEach((m, i) => {
      const x = X(i * GAP + 185);
      if (x > -300 * u && x < W + 300 * u) {
        at(x - 150 * u, G + 2 * u, u * 0.95, () => palm(Math.sin(t + i) * 0.04));
        at(x, G + 2 * u, u * (m === 'air' ? 0.9 : 1.05), () => M[m](night, t));
      }
    });
  box(0, G, W, 5 * u, P[7]);
  box(0, G + 5 * u, W, 9 * u, mixc('#d9cdb4', '#4a5270', P[9] * 1.6));
  box(0, G + 14 * u, W, H - G, P[8]);
  for (let i = 0, s = 90 * u, x = -((cam * u) % s); x < W; x += s, i++) box(x, G + 42 * u, 46 * u, 4 * u, '#ffd84a');
  if (P[9] > 0) {
    c.globalAlpha = P[9];
    const q = c.createLinearGradient(0, Z - 60 * u, 0, G);
    q.addColorStop(0, T < 0.7 ? '#c2502a00' : '#0a114000');
    q.addColorStop(1, T < 0.7 ? '#c2502a' : '#0a1140');
    box(0, Z - 60 * u, W, H, q);
    c.globalAlpha = 1;
  }
  if (night)
    for (let i = i0; i <= i1; i += 1)
      if (i % 4 === 0) {
        const x = X(i * 130 + 40);
        box(x, G - 104 * u, 3 * u, 108 * u, '#1b2744');
        box(x, G - 104 * u, 22 * u, 3 * u, '#1b2744');
        c.globalAlpha = 0.16;
        c.fillStyle = '#ffe9a3';
        c.beginPath();
        c.moveTo(x + 20 * u, G - 101 * u);
        c.lineTo(x - 28 * u, G + 40 * u);
        c.lineTo(x + 68 * u, G + 40 * u);
        c.fill();
        c.globalAlpha = 1;
        cir(x + 20 * u, G - 100 * u, 4 * u, '#fff0b0');
      }
  if (ms2 && S.view === 'play') {
    const n0 = S.n;
    for (let n = n0; n <= Math.min(7, n0 + 1); n++) {
      const used = n === n0 ? crew(n) : 0;
      for (let i = 3; i >= 0; i--) {
        const an = board.find((b) => b.n === n && b.i === i);
        if (i < used && !an) continue;
        const f = FOLK[(n * 3 + i) % 8],
          home = n * GAP + 268 + i * 30;
        let w = home;
        if (an) {
          const k = Math.max(0, Math.min(1, (ms - an.s) / 520));
          w = home + (n * GAP + 150 - home) * k;
          if (k === 1) {
            board.splice(board.indexOf(an), 1);
            heads = Math.max(heads, i + 1);
            kick(150);
            tone(300 + i * 70, 0, 0.12, 'sine', 0.16);
            continue;
          }
        }
        const off = gone && n === n0 && !an;
        if (off) w += Math.max(0, ms - gone - i * 70) * 0.17;
        let hop = 0,
          wob = 0;
        if (an) {
          const k = clamp((ms - an.s) / 520, 0, 1);
          hop = Math.sin(k * Math.PI * 2) ** 2 * 9 + (k > 0.7 ? Math.sin(((k - 0.7) / 0.3) * Math.PI) * 16 : 0);
        } else if (!still.matches) {
          if (ms < cheer) hop = Math.abs(Math.sin(t * 11 + i)) * 15;
          if (ms < nope) wob = Math.sin(t * 34 + i) * 2.5;
        }
        const x = X(w + wob);
        if (x > -40 * u && x < W + 40 * u)
          at(x, G + (15 - hop) * u, u, () =>
            person(f, t + i, !!an || off, !an && !off && (ms < cheer || (i === 0 && !busy))),
          );
      }
    }
  }
  const sp = Math.abs(vel),
    bo = still.matches ? 0 : sp > 40 ? Math.sin(ms * 0.045) * 1.3 : Math.sin(ms * 0.02) * 0.35;
  if (night)
    for (let i = 0; i < 14; i++) {
      const w = W + 40,
        x = ((((h1(i) * w - cam * u + Math.sin(t * 0.7 + i) * 20) % w) + w) % w) - 20,
        a = Math.max(0, Math.sin(t * 1.8 + i * 2.3));
      c.globalAlpha = a;
      cir(x, G - (8 + h1(i + 9) * 70) * u + Math.cos(t + i) * 8, 2.4 * u, '#d9ff6a');
      c.globalAlpha = a * 0.25;
      cir(x, G - (8 + h1(i + 9) * 70) * u + Math.cos(t + i) * 8, 7 * u, '#d9ff6a');
      c.globalAlpha = 1;
    }
  if (sp > 900 && !still.matches) {
    c.globalAlpha = Math.min(0.5, (sp - 900) / 2200);
    for (let i = 0; i < 14; i++) {
      const w = W + 300,
        x = w - ((h1(i) * w + ms * (1.5 + h1(i + 3))) % w) - 150;
      rr(x, h1(i + 6) * B, (60 + h1(i) * 110) * u, 2.5, 2, '#fff');
    }
    c.globalAlpha = 1;
  }
  at(carX + offX, B - (14 + 97) * u, u * 0.8, () => {
    c.translate(0, 14);
    taxi(
      t,
      cam / 17,
      bo,
      T,
      S.view === 'play' ? heads : S.view === 'home' ? 3 : 0,
      S.view === 'play' ? S.n * 3 : 2,
      load8(ms),
    );
  });
  if (sp > 300) {
    c.globalAlpha = 0.35;
    for (let i = 0; i < 4; i++)
      cir(
        carX + offX - (8 + ((ms * 0.12 + i * 19) % 60)) * u,
        B - (20 + i * 3) * u,
        (4 + ((ms * 0.12 + i * 19) % 60) * 0.12) * u,
        '#fff',
      );
    c.globalAlpha = 1;
  }
  if (plane) {
    const k = still.matches ? 0.45 : Math.min(1, (ms - plane) / 6000);
    at(-120 * u + (W + 320 * u) * k, G - 60 * u - G * 0.62 * Math.max(0, k - 0.12) * 1.1, u * 1.05, () => {
      c.rotate(-0.2 * Math.min(1, k * 5));
      jet();
    });
  }
  c.restore();
  effects(rd);
}
/* coins burst from the taxi, then fly into the fare counter */
let fxOn = 0,
  coinK = 0;
function effects(rd) {
  const f = $('fx').getContext('2d');
  if (!fxs.length) {
    if (fxOn) {
      f.clearRect(0, 0, W, H);
      fxOn = 0;
    }
    return;
  }
  fxOn = 1;
  f.clearRect(0, 0, W, H);
  fxs = fxs.filter((p) => {
    p.a += rd;
    if (p.conf) {
      p.vy += 620 * rd;
      p.vx *= 1 - rd * 1.2;
      p.vy *= 1 - rd * 1.5;
      p.x += p.vx * rd;
      p.y += p.vy * rd;
      f.save();
      f.translate(p.x, p.y);
      f.rotate(p.a * p.w);
      f.scale(1, Math.cos(p.a * p.w * 1.7));
      f.fillStyle = p.c;
      f.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
      f.restore();
      return p.a < p.l && p.y < H + 20;
    }
    if (p.a < 0) return true;
    const k = ease(p.a / 0.45),
      h = clamp((p.a - 0.45 - p.d) / 0.42, 0, 1),
      e = h * h * h,
      x0 = p.x + p.dx * k,
      y0 = p.y + p.dy * k + Math.sin(Math.min(1, p.a / 0.9) * Math.PI) * -14,
      x = x0 + (p.tx - x0) * e,
      y = y0 + (p.ty - y0) * e,
      w = Math.max(0.15, Math.abs(Math.cos(p.a * 9 + p.d * 20))),
      r = p.r * (1 - e * 0.35);
    f.fillStyle = '#a86f00';
    f.beginPath();
    f.ellipse(x, y + 2, r * w + 1.5, r + 1, 0, 0, 7);
    f.fill();
    f.fillStyle = '#ffd338';
    f.beginPath();
    f.ellipse(x, y, r * w, r, 0, 0, 7);
    f.fill();
    f.fillStyle = '#fff3b0';
    f.beginPath();
    f.ellipse(x - r * w * 0.25, y - r * 0.2, r * w * 0.3, r * 0.45, 0, 0, 7);
    f.fill();
    if (h >= 1) {
      clink(coinK++ % 16);
      const q = $('cash');
      q.classList.remove('hit');
      q.offsetWidth;
      q.classList.add('hit');
      return false;
    }
    return true;
  });
}
function coins(n) {
  if (still.matches) return;
  coinK = 0;
  const q = $('cash').getBoundingClientRect(),
    tx = q.left + 22,
    ty = q.top + q.height / 2;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.1 + Math.random() * 0.8),
      d = 60 + Math.random() * 120;
    fxs.push({
      a: -i * 0.012,
      x: carX + 110 * u,
      y: B - 70 * u,
      dx: Math.cos(a) * d * 1.3,
      dy: Math.sin(a) * d,
      d: i * 0.03,
      tx,
      ty,
      r: 7 + Math.random() * 4,
    });
  }
}
function confetti(n, x, y, p) {
  if (still.matches) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.12 + Math.random() * 0.76),
      v = p * (0.5 + Math.random());
    fxs.push({
      conf: 1,
      a: 0,
      l: 2 + Math.random() * 1.5,
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      r: 4 + Math.random() * 5,
      w: 3 + Math.random() * 7,
      c: ['#0a8f47', '#ffcf1a', '#0d1b2a', '#ffcf1a', '#dd2035'][i % 5],
    });
  }
}
/* cold open: night road, taxi pulls in, sun comes up, the title lands */
let roll = 1;
const root = document.documentElement;
function opening(ms) {
  const q = (ms - cold) / 1000,
    on = (k, at, f) => {
      if (coldN === k && q >= at) {
        coldN++;
        f();
      }
    };
  T = 1 - 0.45 * ease((q - 0.7) / 1.9);
  const k = ease(q / 1.25);
  offX = (k - 1) * (W * 0.5 + 300 * u);
  cam += Math.max(0, 1 - q / 1.25) * 16;
  B = B0 + (1 - ease((q - 2.25) / 0.6)) * (H * 0.95 - B0);
  on(0, 1.05, () => {
    pv += 1.3;
    kick(120);
    shake(0.35);
  });
  on(1, 1.15, () => root.classList.add('g1'));
  on(2, 1.4, () => {
    shake(0.6);
    kick(200);
    thud(0.5);
    TILES.forEach((tile, i) => flip(tile, 4 + i * 2, i));
  });
  on(3, 2.25, () => root.classList.add('g2'));
  on(4, 3.3, endCold);
}
/* The title is a departure board: tiles run through letters, then land on the right one. */
const TILES = [...document.querySelectorAll('#title .tile')];
const home = TILES.map((tile) => tile.querySelector('use').getAttribute('transform'));
function flip(tile, steps, i) {
  if (still.matches || tile.dataset.busy) return;
  tile.dataset.busy = 1;
  const use = tile.querySelector('use'),
    flap = tile.querySelector('.flap'),
    [, y, sy] = home[i].match(/ (-?[\d.]+)\) scale\([\d.]+ ([\d.]+)/);
  let n = 0;
  const step = () => {
    const last = ++n >= steps || S.view !== 'home';
    const l = last ? tile.dataset.l : 'RUNDFAE'[Math.floor(Math.random() * 7)];
    use.setAttribute('href', `#g${l}`);
    use.setAttribute('transform', last ? home[i] : `translate(${tile.dataset.c - 85} ${y}) scale(1.7 ${sy})`);
    tile.classList.remove('blank');
    flap.animate(
      [
        { opacity: 1, transform: 'scaleY(1)' },
        { opacity: 1, transform: 'scaleY(0)' },
      ],
      {
        duration: 70,
        easing: 'ease-in',
      },
    );
    tap();
    if (last) delete tile.dataset.busy;
    else setTimeout(step, 75);
  };
  step();
}
setInterval(() => {
  if (S.view !== 'home' || cold || document.hidden) return;
  const i = Math.floor(Math.random() * TILES.length);
  flip(TILES[i], 5, i);
}, 4500);
function endCold() {
  if (!cold) return;
  cold = 0;
  offX = 0;
  roll = 0;
  root.classList.remove('cold', 'g1', 'g2');
}
function wipe(fn) {
  if (still.matches) return fn();
  const w = $('wipe');
  if (w.classList.contains('go')) return;
  w.classList.add('go');
  whoosh();
  setTimeout(fn, 335);
  setTimeout(() => w.classList.remove('go'), 700);
}

/* ---------- game ---------- */
let auto;
const HINT = [
  'Think of one nobody else would say.',
  'Skip the obvious one.',
  'Which one would people forget?',
  'Rarer answer, fuller taxi.',
];
/* What the passengers say, by level. */
const REACT = [
  [],
  ['Everybody and dem granny say that!', 'That one easy, man.', 'Yuh can do better than that!'],
  ['Alright, not bad.', 'Yuh a warm up.', 'Yuh know a little thing.'],
  ['Yuh a gwaan good!', 'Hear di big brain!', 'Yes man, yuh sharp!'],
  ['A weh yuh get that from?!', 'Yuh tun up!', 'Big up yuhself! Nobody say that!'],
];
let reviewed = null;
const ready = fetchLive(isoDay(today())).then((x) => {
  reviewed = x ?? load('live', null);
  if (x) save('live', x);
});
function begin() {
  const day = today();
  const found = apply(reviewed);
  const guest = reviewed?.day === isoDay(day) ? found : null;
  S = {
    v: 5,
    view: 'play',
    day,
    route: routeOf(day, guest).route,
    guest,
    took: [],
    n: 0,
    log: [[]],
    miss: [],
    left: SECS,
    msg: HINT[0],
  };
  clearTimeout(auto);
  busy = 0;
  tw = null;
  board = [];
  heads = 0;
  plane = 0;
  shown = 0;
  $('cash').textContent = '$0';
  fxs = [];
  gone = 0;
  streak = 0;
  cam = -GAP;
  busy = 1;
  snap = 1;
  tw = {
    a: cam,
    b: 0,
    s: vt + 250,
    d: still.matches ? 60 : 1900,
    f() {
      busy = 0;
      arrive();
      draw(true);
      focus();
    },
  };
  draw(true);
  const e = $('play');
  e.classList.remove('in');
  e.offsetWidth;
  e.classList.add('in');
  $('s1').textContent = 'First stop';
  setTimeout(horn, 300);
}
let streak = 0;
const arrive = () => {
  numbers(false);
  shake(0.22);
  kick(90);
  tone(180, 0, 0.14, 'sine', 0.2);
};
const focus = () => {
  if (!touch.matches) $('ans').focus();
};
function drive() {
  if (tw || S.view !== 'play') return;
  rewind = 0;
  clearTimeout(auto);
  busy = 1;
  board = [];
  heads = crew(S.n);
  horn();
  whoosh();
  $('say').hidden = true;
  $('b-go').disabled = true;
  $('b-go').textContent = 'Driving…';
  $('ans').disabled = true;
  $('ans').blur();
  const p = S.n < 7 ? places()[S.n + 1].split(', ') : null;
  $('s1').textContent = 'Next stop';
  $('s2').textContent = p ? p[0] : 'Airport';
  swing();
  tw = {
    a: cam,
    b: (S.n + 1) * GAP,
    s: vt,
    d: still.matches ? 60 : 2000,
    f() {
      busy = 0;
      heads = 0;
      gone = 0;
      arrive();
      if (S.n >= 7) finish();
      else {
        S.n++;
        S.log.push([]);
        S.left = SECS;
        S.closed = false;
        S.msg = HINT[S.n % 4];
        draw(true);
        focus();
      }
    },
  };
}
const swing = () => {
  const e = $('sign');
  e.classList.remove('in');
  e.offsetWidth;
  e.classList.add('in');
};
function finish() {
  S.view = 'end';
  S.total = sum();
  tw = null;
  busy = 0;
  if (S.total > load('best2', 0)) save('best2', S.total);
  if (!S.sent) {
    S.sent = 1;
    send({
      type: 'run',
      day: isoDay(S.day),
      total: S.total,
      answers: S.log.flatMap((l, i) => (l[0] && !l[0][2] ? [[ask(i).t, l[0][0], l[0][1]]] : [])),
    });
  }
  const win = TIERS.some((i) => S.total >= i[0]);
  if (win) {
    ding(4);
    plane = vt;
  } else buzz();
  record();
  draw();
  $('end').scrollTop = 0;
  if (win) reveal(2900);
  fxs = [];
  for (let i = 0; i < 8; i++)
    setTimeout(() => S.view === 'end' && tone(520 + i * 60, 0, 0.09, 'triangle', 0.1), 550 + i * 95);
  setTimeout(() => {
    if (S.view !== 'end') return;
    thud(0.5);
    shake(0.7);
    navigator.vibrate?.(40);
    if (win) {
      confetti(70, 0, H * 0.5, 820);
      confetti(70, W, H * 0.5, 820);
    }
  }, 1660);
}
/* ---------- leaderboard ---------- */
/* Only answers the game accepted count here, because anybody can send a wrong one for review. */
const boardScore = (run) => run.log.flat().reduce((t, i) => t + (i[2] ? 0 : PAY[i[1]]), 0);
/* A random key for this device, so one player gets one line a day. */
const boardId = () => {
  let id = load('id', '');
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, '0')).join('');
    save('id', id);
  }
  return id;
};
const myLine = () => {
  const m = load('board', null);
  return m?.day === today() ? m : null;
};
const line = (n, name, score, mine) => {
  const li = el('li', null, mine ? 'me' : '');
  li.append(el('i', String(n)), el('span', name), el('b', money(score)));
  if (mine) li.append(el('span', ' (you)', 'vh'));
  return li;
};
let asked = 0;
async function showBoard() {
  if (account.on) return accountBoard();
  const turn = ++asked,
    run = todaysRun(),
    done = run?.view === 'end',
    score = done ? boardScore(run) : 0,
    mine = myLine();
  $('lh').textContent = `Top drivers, ${solid(dateOf(today()))}`;
  $('lf').hidden = !done || !score || !!mine;
  $('ln').value ||= load('name', '');
  $('lw').textContent = !done
    ? "Finish today's route to put yuh name up."
    : !score
      ? 'Yuh need a fare to get on the board. Try again tomorrow.'
      : mine
        ? ''
        : `Yuh made ${money(score)}.${score < run.total ? " Answers under review don't count here." : ''}`;
  $('ll').replaceChildren();
  $('ly').textContent = 'Loading…';
  if (!$('top').open) $('top').showModal();
  const b = await fetchBoard(isoDay(today()));
  if (turn !== asked) return;
  $('ly').textContent = !b
    ? "Can't reach the leaderboard. Check yuh connection and try again."
    : b.top.length
      ? ''
      : 'Nobody up here yet.';
  if (!b) return;
  // Equal scores share a place.
  const place = (s) => b.scores.filter((x) => x > s).length + 1;
  $('ll').replaceChildren(...b.top.map((t) => line(place(t.s), t.n, t.s, t.n === mine?.name)));
  if (mine && b.top.length && !b.top.some((t) => t.n === mine.name) && b.scores.includes(mine.score))
    $('ll').append(line(place(mine.score), mine.name, mine.score, true));
}
$('b-top').onclick = $('b-top2').onclick = showBoard;
$('b-lx').onclick = () => $('top').close();
$('lf').onsubmit = async (e) => {
  e.preventDefault();
  const run = todaysRun(),
    name = $('ln').value.replace(/’/g, "'").replace(/\s+/g, ' ').trim();
  if (run?.view !== 'end') return showBoard();
  const day = run.day,
    score = boardScore(run);
  $('lb').disabled = true;
  $('lw').textContent = 'Sending…';
  const r = await send({ type: 'board', day: isoDay(day), name, total: score, id: boardId() });
  $('lb').disabled = false;
  if (!r?.ok) {
    $('lw').textContent =
      r?.why === 'name'
        ? "Can't use that name. Try another, with 2 to 16 letters or numbers."
        : r?.why === 'taken'
          ? 'Somebody have that name today. Try another.'
          : "That didn't go through. Try again.";
    return;
  }
  save('name', name);
  save('board', { day, name, score });
  $('b-lx').focus();
  showBoard();
};
if (!online && !account.on) $('b-top').hidden = $('b-top2').hidden = true;
/* ---------- accounts ---------- */
const PLACES =
  'Kingston,St Andrew,St Thomas,Portland,St Mary,St Ann,Trelawny,St James,Hanover,Westmoreland,St Elizabeth,Manchester,Clarendon,St Catherine,USA,UK,Canada,Cayman Islands,Elsewhere in the Caribbean,Somewhere else'.split(
    ',',
  );
const dayOf = (iso) => Math.round(Date.parse(iso) / 864e5);
/* Sends today's score and this device's stamps to the account, and brings back stamps from other devices. */
async function syncPlay() {
  if (!account.me) return false;
  const run = todaysRun(),
    done = run?.view === 'end',
    who = account.me.nickname.toLowerCase(),
    by = load('by', null);
  // On a shared phone, a run belongs to the first account that saved it.
  const mine = done && (by?.day !== run.day || by.who === who);
  const stamps = Object.fromEntries(
    Object.entries(load('pass', {}))
      .filter(([d]) => mine || +d !== today())
      .map(([d, city]) => [isoDay(+d), city]),
  );
  const r = await account.savePlay(isoDay(today()), mine ? boardScore(run) : -1, stamps);
  if (!r?.ok) return false;
  if (mine) save('by', { day: run.day, who });
  save('pass', { ...load('pass', {}), ...Object.fromEntries(Object.entries(r.stamps).map(([d, c]) => [dayOf(d), c])) });
  if (S.view === 'home') homeText();
  return true;
}
async function accountBoard() {
  const turn = ++asked,
    run = todaysRun(),
    done = run?.view === 'end';
  $('lh').textContent = `Top drivers, ${solid(dateOf(today()))}`;
  $('lf').hidden = true;
  $('l-join').hidden = !!account.me;
  $('lw').textContent = !account.me
    ? done
      ? `Yuh made ${money(boardScore(run))}. Sign up free to put it on the board.`
      : "Sign up free, and yuh score goes on the board when yuh finish today's route."
    : done
      ? ''
      : "Finish today's route to get on the board.";
  $('ll').replaceChildren();
  $('ly').textContent = 'Loading…';
  if (!$('top').open) $('top').showModal();
  if (account.me && done) await syncPlay();
  const b = await account.board(isoDay(today()));
  if (turn !== asked) return;
  $('ly').textContent = !b
    ? "Can't reach the leaderboard. Check yuh connection and try again."
    : b.top.length
      ? ''
      : 'Nobody up here yet.';
  if (!b) return;
  const place = (s) => b.scores.filter((x) => x > s).length + 1;
  $('ll').replaceChildren(...b.top.map((t) => line(place(t.s), t.n, t.s, t.me)));
  if (b.mine && !b.top.some((t) => t.me))
    $('ll').append(line(place(b.mine), account.me?.nickname ?? 'You', b.mine, true));
}
$('l-join').onclick = () => {
  $('top').close();
  openAcc();
};
let accEmail = '',
  accNext = null, // what to open once they're signed up
  sure = false;
const SAY = {
  offline: "Can't reach us right now. Check yuh connection and try again.",
  wait: 'Too many tries. Wait a minute and try again.',
  email: "Couldn't send to that email. Check it and try again.",
  code: "That code isn't right, or it's too old. Check the newest email.",
  name: "Can't use that nickname. Try another, with 2 to 16 letters or numbers.",
  taken: 'Somebody have that nickname already. Try another.',
  age: 'Yuh need to be 16 or older to sign up. Yuh can still play without an account.',
  place: 'Pick where yuh live.',
  signin: 'Yuh got signed out. Sign in again.',
};
function accStep(step, note = '') {
  for (const [n, id] of [
    [1, 'af1'],
    [2, 'af2'],
    [3, 'af3'],
  ])
    $(id).hidden = n !== step;
  const me = account.me;
  $('ah').textContent = step === 3 ? (me ? 'Mi account' : 'Almost done') : 'Sign up or sign in';
  $('aw').textContent =
    step === 1
      ? 'Get on the leaderboard and keep yuh passport on any phone. No password needed.'
      : step === 2
        ? `We sent a code to ${accEmail}. Check spam if you don't see it.`
        : step === 3
          ? me
            ? `Signed in as ${account.email}.`
            : "Pick a nickname. Everybody can see it, so don't use yuh full name."
          : '';
  $('a-g').hidden = !CONFIG.ACCOUNTS.GOOGLE;
  $('a16l').hidden = !!me;
  $('a16').required = !me;
  $('a-save').textContent = me ? 'Save changes' : 'Create mi account';
  $('amore').hidden = step !== 3;
  $('a-data').hidden = !me;
  $('a-del').textContent = 'Delete mi account';
  sure = false;
  $('am').textContent = note;
}
async function openAcc(next = null) {
  accNext = next;
  accStep(account.signedIn ? 0 : 1);
  if (!$('acc').open) $('acc').showModal();
  $('acc').scrollTop = 0;
  if (account.signedIn) await accLoad();
}
async function accLoad() {
  $('am').textContent = 'Loading…';
  const ok = await account.load();
  accButton();
  if (!ok) return accStep(account.signedIn ? 0 : 1, account.signedIn ? SAY.offline : SAY.signin);
  const me = account.me;
  $('an').value = me?.nickname ?? load('name', '');
  $('ap').value = me?.place ?? '';
  // The two email choices start unticked. Agreeing has to be the player's own choice.
  $('a-news').checked = !!me?.news_since;
  $('a-off').checked = !!me?.offers_since;
  $('a16').checked = false;
  accStep(3);
  if (!me) return;
  await syncPlay();
  accDone();
}
const accButton = () => {
  $('b-acc').hidden = !account.on;
  $('b-acc').textContent = account.signedIn ? 'Mi account' : 'Sign up';
};
/* Stops a second tap while the first is on its way. */
const during = async (form, job) => {
  const b = [...form.querySelectorAll('button')];
  b.forEach((x) => (x.disabled = true));
  $('am').textContent = 'One second…';
  try {
    await job();
  } finally {
    b.forEach((x) => (x.disabled = false));
  }
};
$('ap').replaceChildren(new Option('Choose one', ''), ...PLACES.map((p) => new Option(p, p)));
$('b-acc').onclick = () => openAcc();
$('a-x').onclick = () => $('acc').close();
$('a-back').onclick = () => accStep(1);
$('a-g').onclick = () => account.google();
$('af1').onsubmit = (e) => {
  e.preventDefault();
  during($('af1'), async () => {
    accEmail = $('ae').value.trim().toLowerCase();
    const bad = await account.sendCode(accEmail);
    if (bad) return ($('am').textContent = SAY[bad]);
    $('ac').value = '';
    accStep(2);
    $('ac').focus();
  });
};
$('af2').onsubmit = (e) => {
  e.preventDefault();
  during($('af2'), async () => {
    const bad = await account.useCode(accEmail, $('ac').value.replace(/\s/g, ''));
    if (bad) return ($('am').textContent = SAY[bad]);
    await accLoad();
  });
};
const accDone = () => {
  const next = accNext;
  accNext = null;
  if (!next) return;
  $('acc').close();
  next();
};
$('af3').onsubmit = (e) => {
  e.preventDefault();
  during($('af3'), async () => {
    const isNew = !account.me;
    const r = await account.saveProfile({
      nickname: $('an').value,
      place: $('ap').value,
      is_16: $('a16').checked,
      news: $('a-news').checked,
      offers: $('a-off').checked,
      policy: CONFIG.ACCOUNTS.POLICY,
    });
    if (!r?.ok) return ($('am').textContent = SAY[r?.why] ?? SAY.offline);
    await account.load();
    await syncPlay();
    accStep(3, isNew ? 'Yuh in! Yuh score and stamps save to yuh account now.' : 'Saved.');
    if (isNew) accDone();
  });
};
/* The passport is safe in the account, so signing out clears it from a shared phone. */
const forget = () => {
  for (const k of ['pass', 'stamped', 'best2', 'name', 'board', 'by']) localStorage.removeItem('yr-' + k);
  accButton();
  if (S.view === 'home') homeText();
};
$('a-out').onclick = async () => {
  const run = todaysRun(),
    owner = load('by', null);
  if (account.me && !(await syncPlay())) return ($('am').textContent = SAY.offline);
  await account.signOut();
  forget();
  if (run && owner) save('by', owner);
  accStep(1, 'Signed out.');
};
$('a-data').onclick = async () => {
  const d = await account.everything();
  if (!d) return ($('am').textContent = SAY.offline);
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
  a.download = 'run-di-fare-mi-data.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('a-del').onclick = async () => {
  if (!sure) {
    sure = true;
    $('a-del').textContent = 'Yes, delete it for good';
    $('am').textContent = "This deletes yuh account, scores and stamps. It can't be undone.";
    return;
  }
  if (!(await account.remove())) return ($('am').textContent = SAY.offline);
  forget();
  accStep(1, 'Yuh account is deleted.');
};
if (account.on)
  account.returning().then(async (back) => {
    if (back != null) {
      if (!back) {
        openAcc();
        $('am').textContent = "Google sign-in didn't finish. Try again, or use yuh email.";
      } else await openAcc();
    } else if (account.signedIn && (await account.load())) await syncPlay();
    accButton();
  });
accButton();
/* ---------- passport ---------- */
const record = () => {
  const book = load('pass', {});
  if (book[S.day] == null) save('pass', { ...book, [S.day]: prize()?.[1] ?? '' });
  syncPlay();
};
/* A new stamp waits for the player to press it in. */
const reveal = (ms) => {
  const run = S;
  setTimeout(() => {
    if (S !== run || S.view !== 'end' || document.querySelector('dialog[open]')) return;
    if (load('stamped', 0) !== S.day) openBook(true);
  }, ms);
};
let inking = false;
const solid = (s) => s.replace(' ', '\u00a0');
function openBook(fresh) {
  if (account.on && !account.me) {
    openAcc(() => openBook(fresh));
    if (!account.signedIn) {
      $('ah').textContent = fresh ? 'Yuh get a stamp!' : 'Mi passport';
      $('aw').textContent =
        'Sign up free to stamp yuh passport and keep it on any phone. Stamps yuh already earned are waiting.';
    }
    return;
  }
  const book = load('pass', {}),
    city = book[today()],
    { count, streak: days, places: got } = tally(book, today());
  inking = !!fresh && !!city;
  $('kh').textContent = inking ? `Yuh reach ${solid(city)}!` : 'Mi passport';
  $('kp').textContent = inking
    ? 'Tap di page and stamp it.'
    : got
      ? `${got} of 5 places${days > 1 ? `, ${days} days in a row` : ''}. Saved ${account.me ? 'to yuh account' : 'on this device'}.`
      : account.me
        ? 'Reach a place and yuh get the stamp.'
        : 'Reach a place and yuh get the stamp. No login needed, yuh stamps save on this phone or computer.';
  $('ks').hidden = !inking;
  $('ks').className = '';
  if (inking) $('ks').innerHTML = stampSvg(city, dateOf(S.day).toUpperCase());
  $('book').classList.toggle('one', inking);
  $('kg').replaceChildren(
    ...[...TIERS].reverse().map(([m, c]) => {
      const n = (count[c] || 0) - (inking && c === city ? 1 : 0),
        last = Math.max(...Object.keys(book).filter((d) => book[d] === c));
      const li = el('li', null, inking && c === city ? 'due' : n ? 'has' : '');
      if (n || (inking && c === city)) li.innerHTML = stampSvg(c, dateOf(last).toUpperCase());
      if (!n) li.append(el('span', c), el('b', money(m)));
      const times = count[c] || 0;
      if (times > 1) li.append(el('em', `×${times}`));
      li.setAttribute('aria-label', times ? `${c}, ${times} stamp${times > 1 ? 's' : ''}` : `${c}, not reached yet`);
      return li;
    }),
  );
  $('b-kx').textContent = inking ? 'Stamp it!' : 'Close';
  $('b-kx').className = inking ? 'btn red' : 'btn';
  if (!$('book').open) $('book').showModal();
  $('book').scrollTop = 0;
}
$('ks').onclick = () => inking && $('b-kx').click();
$('b-kx').onclick = () => {
  if (!inking) return $('book').close();
  inking = false;
  const book = load('pass', {}),
    city = book[S.day],
    { count, streak: days, places: got } = tally(book, S.day);
  save('stamped', S.day);
  $('ks').className = 'ink';
  setTimeout(
    () => {
      thud(0.7);
      forward();
      navigator.vibrate?.([70, 40, 30]);
      $('kg').querySelector('.due')?.classList.add('ink');
      $('book').classList.remove('hit');
      $('book').offsetWidth;
      $('book').classList.add('hit');
      confetti(90, 0, H * 0.6, 950);
      confetti(90, W, H * 0.6, 950);
      $('kh').textContent = count[city] > 1 ? `${solid(city)} stamp ${count[city]}!` : `First ${solid(city)} stamp!`;
      $('kp').textContent = `Big up yuhself! ${got} of 5 places${days > 1 ? `, ${days} days in a row` : ''}.`;
    },
    still.matches ? 0 : 210,
  );
  $('b-kx').textContent = 'See mi result';
  $('b-kx').className = 'btn';
};
$('book').onclose = () => {
  if (S.view === 'end' && load('pass', {})[S.day]) save('stamped', S.day);
};
$('b-book').onclick = $('b-book2').onclick = () => openBook(false);
const leave = (ms) => {
  busy = 1;
  S.closed = true;
  clearTimeout(auto);
  auto = setTimeout(drive, ms);
};
function timeup() {
  S.left = 0;
  S.msg = 'Time up! They took the next taxi.';
  gone = vt;
  streak = 0;
  buzz();
  shake(0.3);
  navigator.vibrate?.(60);
  leave(1500);
  $('ans').value = '';
  draw();
}
function pickup(name, rare, pend, typed) {
  const l = S.log[S.n],
    t = vt;
  for (let i = 0; i < rare; i++) board.push({ n: S.n, i, s: t + 120 + i * 170 });
  streak = rare >= 3 ? streak + 1 : 0;
  l.push(pend ? [name, rare, 1] : [name, rare]);
  drop = vt + 150;
  S.took[S.n] = Math.round(SECS - S.left);
  S.near = null;
  delete S.miss[S.n];
  S.msg = pend
    ? `${name} is under review. Hop in for ${money(PAY[1])}.`
    : `${typed ? 'Autocorrected to ' : ''}${name}${typed ? ',' : ''} pays ${money(PAY[rare])}. ${REACT[rare][S.n % REACT[rare].length]}`;
  ding(rare);
  cd = rare > 1 ? 900 : 750;
  coins([0, 4, 8, 15, 28][rare]);
  shake([0, 0.12, 0.25, 0.45, 0.85][rare]);
  zoom = [0, 0.01, 0.025, 0.05, 0.1][rare];
  stop([0, 0, 0, 55, 110][rare]);
  if (rare >= 3) cheer = vt + 1500;
  if (rare === 4) {
    ray = 1.5;
    confetti(80, carX + 110 * u, B - 60 * u, 760);
    thud(0.5);
    navigator.vibrate?.([30, 40, 60]);
  }
  const now = sum(),
    reach = TIERS.find((i) => now >= i[0] && now - PAY[pend ? 1 : rare] < i[0]);
  shout(
    pend ? 'Noted!' : FRUIT[rare].level + '!',
    `+${money(PAY[rare])}${streak > 1 ? `, ${streak} in a row!` : ''}`,
    ['', '#fff', '#c9f08a', '#ffb347', '#ffcf1a'][rare],
    rare === 4 && !pend,
  );
  let at = 1150;
  if (rare === 4 && !pend) {
    later(at, () => {
      forward();
      if (!still.matches) rewind = vt;
      cheer = vt + 1500;
      shout('Pull up!', 'Wheel it again!', '#5fe39a', true);
    });
    at += 1250;
  }
  if (reach) {
    later(at, () => departures(reach[1]));
    at += 2300;
  }
  $('ans').value = '';
  leave(Math.max(2000, at + 250));
  draw();
}
/* Big words over the road, one after another. They stop if the player leaves the stop. */
function shout(a, b, col, big) {
  $('st1').textContent = a;
  $('st1').style.color = col;
  $('st2').textContent = b;
  const s = $('stamp');
  s.classList.toggle('big', !!big);
  s.classList.remove('go');
  s.offsetWidth;
  s.classList.add('go');
}
/* Reaching a new city drops a departure board that flips to its name. */
function departures(city) {
  const box = $('flaps'),
    name = city.toUpperCase(),
    AZ = 'ABCDEGHIKLMNORTUWY';
  box.replaceChildren(...[...name].map((l) => el('i', '', l === ' ' ? 'sp' : '')));
  box.style.setProperty('--n', name.length);
  $('bt').textContent = city;
  $('board').hidden = false;
  whoosh();
  const tiles = [...box.children],
    run = S,
    n = S.n;
  let k = 0;
  const end = still.matches ? 0 : 5,
    id = setInterval(() => {
      const off = S !== run || S.view !== 'play' || S.n !== n || tw;
      tiles.forEach((tile, i) => {
        if (name[i] === ' ' || k > end + i) return;
        tile.textContent = k === end + i ? name[i] : AZ[Math.floor(Math.random() * AZ.length)];
        tile.classList.toggle('set', k === end + i);
        tile.classList.remove('flip');
        tile.offsetWidth;
        tile.classList.add('flip');
      });
      if (k <= end + name.length) tap();
      if (k === end + name.length - 1) {
        ding(4);
        shake(0.35);
        navigator.vibrate?.([40, 50, 40]);
        confetti(60, W / 2, $('board').getBoundingClientRect().bottom, 700);
      }
      if (off || k > end + name.length + 24) {
        clearInterval(id);
        $('board').hidden = true;
      }
      k++;
    }, 60);
}
const later = (ms, f) => {
  const n = S.n,
    run = S;
  setTimeout(() => S === run && S.view === 'play' && S.n === n && !tw && f(), ms);
};
function answer(raw) {
  raw = raw.trim();
  if (busy || S.view !== 'play') return;
  if (!raw) {
    S.msg = 'Type an answer first, or tap Skip stop.';
    S.near = null;
    draw();
    return focus();
  }
  const { hit, near, fixed } = match(ask(S.n), raw);
  if (hit) return pickup(hit.n, hit.r, 0, fixed && raw);
  S.miss[S.n] = raw;
  S.near = near ? [near.n, near.r] : null;
  S.msg = near ? `“${raw}”? Did you mean this one?` : `“${raw}” isn't on our list.`;
  nope = vt + 450;
  shake(0.2);
  buzz();
  const k = $('say');
  k.style.animation = 'none';
  k.offsetWidth;
  k.style.animation = 'shake .3s';
  navigator.vibrate?.(60);
  $('ans').value = '';
  draw();
  focus();
}
/* disputes and suggested questions wait in this browser until the player sends them */
const inbox = () => load('inbox', []);
const keep = (item) => save('inbox', [...inbox(), item]);
const dispute = (n) => {
  const item = { q: ask(n).t, a: S.miss[n] };
  if (online) send({ type: 'answer', ...item }).then((ok) => ok || keep(item));
  else keep(item);
  return item.a;
};
function note() {
  return (
    'Run Di Fare suggestions\n\n' +
    inbox()
      .map((i) => (i.a ? `Should be accepted: ${i.a}\nQuestion: ${i.q}` : `New question: ${i.n}\nAnswers: ${i.l}`))
      .join('\n\n')
  );
}
function openSug() {
  const b = inbox();
  $('box').hidden = !b.length;
  $('bn').textContent = b.length === 1 ? '1 suggestion saved.' : b.length + ' suggestions saved.';
  $('bl').replaceChildren(...b.map((i) => el('li', i.a ? `“${i.a}” for ${i.q}` : i.n)));
  $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(note());
  if (!$('sug').open) {
    $('sm').textContent = '';
    $('sug').showModal();
  }
}
let ls = 0;
function clock() {
  const n = Math.ceil(S.left);
  if (!busy && n !== ls && S.view === 'play') {
    ls = n;
    save('run', S);
    if (n <= 8 && n > 0) {
      tone(n % 2 ? 880 : 740, 0, 0.07, 'square', 0.05);
      $('c2').style.animation = 'none';
      $('c2').offsetWidth;
      $('c2').style.animation = '';
    }
    if (n === 12) {
      horn();
      kick(80);
    }
  }
  $('c2').textContent = Math.ceil(S.left);
  $('clk').classList.toggle('low', S.left <= 8);
  $('say').classList.add('tick');
  $('say').style.setProperty('--k', S.left / SECS);
}
const el = (t, txt, k) => {
  const e = document.createElement(t);
  if (txt != null) e.textContent = txt;
  if (k) e.className = k;
  return e;
};
function homeText() {
  const run = todaysRun(),
    done = run?.view === 'end';
  $('b-day').textContent = done ? "See today's result" : run ? "Continue today's route" : "Drive today's route";
  const got = tally(load('pass', {}), today()).places;
  $('b-book').textContent = got ? `Mi passport ${got}/5` : 'Mi passport';
  $('best').textContent = done
    ? `You made ${money(run.total)} today. 8 new questions in ${wait()}.`
    : run
      ? `You're at stop ${run.n + 1} of 8.`
      : '8 new questions every day. Same 8 for everybody.';
}
function draw(pop) {
  const v = S.view,
    pl = v === 'play';
  if (v !== 'home') save('run', S);
  $('title').hidden = $('home').hidden = v !== 'home';
  $('hud').hidden = $('play').hidden = !pl;
  $('end').hidden = v !== 'end';
  $('say').hidden = !pl || !!tw;
  $('b-snd').textContent = snd ? 'Sound on' : 'Sound off';
  $('b-mute').setAttribute('aria-label', snd ? 'Turn sound off' : 'Turn sound on');
  $('b-mute').innerHTML =
    `<svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><path d="M2 9h5l6-5v16l-6-5H2z" fill="currentColor"/><path d="${snd ? 'M17 8q3 4 0 8M20 5q6 7 0 14' : 'M17 9l6 6M23 9l-6 6'}" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg>`;
  if (v === 'home') {
    const w = inbox().length;
    $('b-sug').textContent = w ? `Send ${w} suggestion${w > 1 ? 's' : ''}` : 'Add a question';
    homeText();
  }
  if (pl) {
    const l = S.log[S.n],
      p = places()[S.n].split(', ');
    $('s1').textContent = p[1];
    $('s2').textContent = p[0];
    $('s2').classList.toggle('long', p[0].length > 11);
    if (pop) swing();
    $('c1').textContent = 'Seconds left';
    clock();
    $('line').innerHTML = Array.from(
      { length: 9 },
      (_, i) =>
        (i ? `<i class="${i <= S.n ? 'on' : ''}"></i>` : '') +
        `<b class="${i < S.n ? 'on' : i === S.n ? 'now' : ''}"></b>`,
    ).join('');
    $('q').textContent = ask(S.n).t;
    $('q').classList.toggle('long', ask(S.n).t.length > 34);
    $('msg').textContent = S.msg;
    $('no').hidden = busy || !S.miss[S.n];
    $('yes').hidden = busy || !S.near;
    if (S.near) $('yes').textContent = `${S.near[0]}?`;
    if (pop) {
      const s = $('say');
      s.style.animation = 'none';
      s.offsetWidth;
      s.style.animation = '';
    }
    const got = l[0]?.[1];
    $('seats').className = got ? 'got' : '';
    $('seats').innerHTML = [1, 2, 3, 4]
      .map(
        (r) =>
          `<div class="r${r}${got === r ? ' hit' : ''}"><b>${fruitSvg(r)}${money(PAY[r])}</b>${FRUIT[r].level}</div>`,
      )
      .join('');
    const t = sum(),
      top = TIERS[0][0],
      nx = [...TIERS].reverse().find((i) => i[0] > t);
    $('next').textContent = nx ? `${nx[1]}: ${money(nx[0] - t)} more` : 'London! Yuh can go anywhere!';
    $('bar').style.transform = `scaleX(${Math.min(1, t / top)})`;
    $('pl').style.left = `${Math.min(1, t / top) * 100}%`;
    $('pips').innerHTML = TIERS.map(
      ([m, c]) => `<b class="${t >= m ? 'on' : ''}" style="left:${(m / top) * 100}%">${CODES[c]}</b>`,
    ).join('');
    count(t);
    $('ans').disabled = !!busy;
    $('b-go').disabled = !!busy;
    $('b-go').textContent = busy ? (tw ? 'Driving…' : got ? 'Driving off…' : 'Time up') : 'Skip stop';
  }
  if (v === 'end') result();
  size();
}
let ct,
  cd = 0;
function count(to) {
  if (to === shown) return;
  clearInterval(ct);
  const a = shown,
    s = performance.now() + cd;
  cd = 0;
  shown = to;
  if (still.matches || a === to) {
    $('cash').textContent = money(to);
    return;
  }
  ct = setInterval(() => {
    const k = clamp((performance.now() - s) / 600, 0, 1);
    $('cash').textContent = money(Math.round((a + (to - a) * k) / 50) * 50);
    if (k === 1) clearInterval(ct);
  }, 30);
}
const prize = () => TIERS.find((i) => S.total >= i[0]);
function result() {
  const w = prize(),
    a = ROUTES[S.route].air,
    from = a[0] === 'S' ? 'MBJ' : 'KIN',
    f = S.log.flat();
  $('eh').textContent = w ? 'You gone a foreign!' : 'Fare too short';
  $('ph1').textContent = 'Boarding pass';
  $('ph2').textContent = dateOf(S.day);
  $('miss').textContent = w ? 'Gone!' : 'No fare';
  $('miss').classList.toggle('ok', !!w);
  const box = $('fly');
  const A = el('span', null, 'd'),
    Z = el('span', null, 'd r');
  A.append(from, el('span', a.split(' ')[0] === 'Sangster' ? 'Montego Bay' : 'Kingston'));
  const to = w;
  Z.append(to ? CODES[to[1]] : from, el('span', to ? to[1] : 'Still a yard'));
  box.replaceChildren(A);
  box.insertAdjacentHTML(
    'beforeend',
    '<svg viewBox="0 0 54 30" aria-hidden="true"><path d="M2 17l6-1 5 4 11-1-8-15h5l14 14 12-1q6 1 6 3t-6 3H13Z" fill="#dd2035"/></svg>',
  );
  box.append(Z);
  $('facts').replaceChildren(
    ...[
      ['Fares', money(S.total)],
      ['Passengers', f.reduce((a, k) => a + k[1], 0)],
      ['Genius', f.filter((k) => k[1] === 4).length],
      ['Answered', f.length + '/8'],
    ].map(([k, x]) => {
      const d = el('div', k);
      d.append(el('b', x));
      return d;
    }),
  );
  const top = Array.from({ length: 8 }, (_, i) => Math.max(0, ...(S.log[i] || []).map((k) => k[1])));
  $('sq').innerHTML = top.map((r, i) => `<i class="r${r}" style="--i:${i}">${r ? fruitSvg(r) : ''}</i>`).join('');
  $('sq').setAttribute(
    'aria-label',
    'Your answers, stop by stop: ' + top.map((r) => (r ? FRUIT[r].level : 'none')).join(', '),
  );
  document.querySelector('.pass').style.setProperty('--hole', '#363d58');
  $('log').replaceChildren(
    ...S.log.map((g, i) => {
      const q = ask(i),
        li = el('li');
      li.append(
        el('b', q.t),
        el('b', money(g.reduce((s, k) => s + PAY[k[1]], 0))),
        el(
          'span',
          g.length
            ? `${g[0][0]}${g[0][2] ? ' (under review)' : `. ${FRUIT[g[0][1]].level}!`}`
            : S.miss[i]
              ? `You tried “${S.miss[i]}”`
              : 'Nobody picked up',
        ),
      );
      if (!g.length && S.miss[i]) {
        const b = el('button', 'Should be accepted', 'dis');
        b.type = 'button';
        b.onclick = () => {
          dispute(i);
          b.disabled = true;
          b.textContent = online ? 'Sent for review' : 'Saved to send';
        };
        li.append(b);
      }
      return li;
    }),
  );
  makePic();
  const low = TIERS[TIERS.length - 1],
    next = [...TIERS].reverse().find((i) => i[0] > S.total);
  $('nxt').replaceChildren(
    el(
      'b',
      w
        ? next
          ? `${next[1]} was only ${money(next[0] - S.total)} away.`
          : 'Nobody can fly farther than you today.'
        : `You were ${money(low[0] - S.total)} short of ${low[1]}.`,
    ),
    `8 new questions in ${wait()}`,
  );
}
/* A tall picture of the result for WhatsApp Status and Instagram. It never shows the answers. */
function postcard() {
  const main = c,
    cvs = document.createElement('canvas'),
    w = prize();
  cvs.width = 1080;
  cvs.height = 1350;
  const x = cvs.getContext('2d');
  const text = (s, y, px, col, font = '"Bowlby One"', max = 960) => {
    x.font = `${font === 'Outfit' ? 800 : 400} ${px}px ${font},sans-serif`;
    x.textAlign = 'center';
    x.fillStyle = col;
    x.fillText(s, 540, y, max);
  };
  useContext(x);
  try {
    const g = x.createLinearGradient(0, 0, 0, 1000);
    g.addColorStop(0, '#10205a');
    g.addColorStop(0.5, '#b0466f');
    g.addColorStop(1, '#ffb35c');
    box(0, 0, 1080, 1350, g);
    cir(880, 760, 120, '#ffe7a0');
    pa('M0 960Q160 800 340 880T700 830 1080 900V1100H0z', '#7a3c63');
    pa('M0 1010Q240 900 480 970T1080 950V1100H0z', '#275a4c');
    at(985, 1090, 2.6, () => palm(0));
    at(95, 1090, 2.2, () => palm(0));
    box(0, 1086, 1080, 264, '#454b5a');
    box(0, 1086, 1080, 14, '#d9cdb4');
    [...'RUN DI FARE'].forEach((l, i) => {
      if (l === ' ') return;
      const X = 68 + i * 86;
      rr(X, 56, 80, 112, 14, '#0b0c0e');
      rr(X + 3, 59, 74, 51, 10, '#25282d');
      x.font = '400 74px "Bowlby One",sans-serif';
      x.textAlign = 'center';
      x.fillStyle = i > 6 ? '#ffce05' : '#fff';
      x.fillText(l, X + 40, 139, 70);
      box(X, 110, 80, 4, '#0b0c0e');
    });
    text(w ? 'Mi gone a foreign!' : 'Mi still a yard', 290, 88, '#fff');
    text(w ? `Mi get di ${w[1]} stamp` : 'Fare too short today', 356, 44, '#ffe7a0', 'Outfit');
    if (w)
      at(360, 392, 1, () => {
        x.translate(180, 180);
        x.rotate(-0.12);
        x.translate(-162, -174);
        x.scale(3.24, 3.24);
        drawStamp(x, w[1], dateOf(S.day).toUpperCase());
      });
    Array.from({ length: 8 }, (_, i) => S.log[i]?.[0]?.[1] ?? 0).forEach((r, i) => {
      const k = w ? 104 : 180,
        X = w ? 68 + i * 120 : 150 + (i % 4) * 200,
        Y = w ? 742 : 400 + Math.floor(i / 4) * 200;
      rr(X, Y, k, k, k * 0.16, r ? '#fff' : '#ffffff40');
      if (r) at(X + k * 0.1, Y + k * 0.1, k / 60, () => FRUIT[r].art.forEach(([d, f]) => pa(d, f)));
    });
    text(`${money(S.total)} in fares`, w ? 902 : 868, w ? 44 : 56, '#fff');
    at(330, 1000, 1.4, () =>
      taxi(
        0,
        0,
        0,
        0.4,
        4,
        2,
        S.log.filter((l) => l[0]).map((l) => [l[0][1], 0]),
      ),
    );
    box(0, 1190, 1080, 160, '#ffcf1a');
    text('How far yuh reach?', 1262, 62, '#0d1b2a');
    text(SITE, 1318, 38, '#0d1b2a', 'Outfit');
  } finally {
    useContext(main);
  }
  return cvs;
}
function share() {
  const w = prize(),
    sq = ['⬜', ...FRUIT.slice(1).map((x) => x.emoji)];
  return `Run Di Fare, ${dateOf(S.day)} 🚕\n${w ? `Mi get di ${w[1]} stamp! 🛂` : 'Mi still a yard'}\n${Array.from({ length: 8 }, (_, i) => sq[Math.max(0, ...(S.log[i] || []).map((k) => k[1]))]).join('')}\n${money(S.total)} in fares${S.log.flat().some((k) => k[2]) ? ' (some under review)' : ''}\nHow far yuh reach?\nhttps://${SITE}`;
}

$('lv').innerHTML = [1, 2, 3, 4]
  .map((r) => `<span class="r${r}">${fruitSvg(r)}<b>${money(PAY[r])}</b>${FRUIT[r].level}</span>`)
  .join('');
$('keys').innerHTML = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']
  .map(
    (r, i) =>
      `<div>${[...r].map((k) => `<button type="button" tabindex="-1" data-k="${k}">${k}</button>`).join('')}${i === 2 ? '<button type="button" class="bk" tabindex="-1" data-k="back"><svg width="24" height="18" viewBox="0 0 24 18"><path d="M8 1h14v16H8L1 9zM12 6l6 6M18 6l-6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>' : ''}</div>`,
  )
  .join('');
/* The 123 key swaps the top row for numbers, so "4x100" can be typed without switching back and forth. */
const TOP = [...$('keys').firstElementChild.children];
let nums = false;
function numbers(on) {
  nums = on;
  TOP.forEach((b, i) => (b.textContent = b.dataset.k = (on ? '1234567890' : 'qwertyuiop')[i]));
  $('nk').textContent = on ? 'ABC' : '123';
}
$('nk').onpointerdown = (e) => {
  e.preventDefault();
  if ($('ans').disabled) return;
  numbers(!nums);
  navigator.vibrate?.(6);
  tap();
};
const type = (k) => {
  const a = $('ans');
  if (a.disabled) return;
  a.value = k === 'back' ? a.value.slice(0, -1) : (a.value + k).slice(0, 40);
  navigator.vibrate?.(6);
  tap();
};
$('keys').onpointerdown = (e) => {
  const b = e.target.closest('button');
  if (b) {
    e.preventDefault();
    type(b.dataset.k);
  }
};
$('sp').onpointerdown = (e) => {
  e.preventDefault();
  type(' ');
};
if (touch.matches) $('ans').inputMode = 'none';
let then = false;
/* Start today's run, pick it up where it stopped, or show how it went. */
function today8() {
  const run = todaysRun();
  if (!run) return begin();
  apply(reviewed);
  S = run;
  fxs = [];
  snap = 1;
  shown = sum();
  $('cash').textContent = money(shown);
  cam = (S.view === 'end' ? 8 : S.n) * GAP;
  heads = S.view === 'end' ? 0 : crew(S.n);
  if (S.closed && S.view === 'play') leave(600);
  if (S.view === 'end') record();
  draw(true);
  if (S.view === 'end' && prize()) reveal(900);
  focus();
}
$('b-day').onclick = () => {
  if (load('seen', 0) || todaysRun()) return ready.then(() => wipe(today8));
  then = true;
  $('how').showModal();
  $('how').scrollTop = 0;
};
$('no').onclick = () => {
  if (busy || !S.miss[S.n]) return;
  pickup(dispute(S.n), 1, 1);
};
$('yes').onclick = () => {
  if (!busy && S.near) pickup(S.near[0], S.near[1]);
};
$('b-sug').onclick = $('b-sug2').onclick = openSug;
$('b-sx').onclick = () => $('sug').close();
$('sug').onclose = () => {
  if (S.view === 'home') draw();
};
$('sf').onsubmit = async (e) => {
  e.preventDefault();
  const n = $('sq1').value.trim(),
    l = $('sa1')
      .value.trim()
      .replace(/\s*\n\s*/g, ', ');
  if (!n || !l) return;
  $('sf').reset();
  $('sm').textContent = online ? 'Sending…' : '';
  const sent = online && (await send({ type: 'question', q: n, l }));
  if (!sent) keep({ n, l });
  openSug();
  $('sm').textContent = sent
    ? "Sent. We'll check it and add more answers. If it's picked, it goes in a daily route."
    : 'Saved. Add another, or send it.';
};
$('b-cs').onclick = async () => {
  try {
    await navigator.clipboard.writeText(note());
    $('sm').textContent = 'Copied. Paste it in a message to us.';
  } catch {
    $('sm').textContent = 'Copying is blocked here. Use Send on WhatsApp.';
  }
};
$('b-cl').onclick = () => {
  save('inbox', []);
  openSug();
  $('sm').textContent = 'List cleared.';
};
if (online && CONFIG.EMAILS) $('mail').hidden = false;
$('mail').onsubmit = async (e) => {
  e.preventDefault();
  $('mm').textContent = 'Sending…';
  const ok = await send({ type: 'email', email: $('em').value.trim(), agreed: $('ok').checked });
  $('mm').textContent = ok?.ok ? "You're on the list." : "That didn't go through. Try again.";
  if (ok?.ok) $('mail').reset();
};
$('b-home').onclick = $('b-out').onclick = () =>
  wipe(() => {
    snap = 1;
    fxs = [];
    gone = 0;
    roll = 1;
    clearTimeout(auto);
    if (S.view === 'play') save('run', S);
    tw = null;
    busy = 0;
    board = [];
    heads = 0;
    S = { view: 'home' };
    plane = 0;
    draw();
  });
$('b-how').onclick = () => {
  then = false;
  $('how').showModal();
  $('how').scrollTop = 0;
};
$('b-ok').onclick = () => {
  save('seen', 1);
  const d = then;
  then = false;
  $('how').close();
  if (d) ready.then(() => wipe(today8));
};
$('how').oncancel = () => {
  then = false;
};
$('b-snd').onclick = () => {
  snd = snd ? 0 : 1;
  save('snd', snd);
  sound.on = snd;
  if (!snd) hush();
  draw();
  horn();
};
$('b-mute').onclick = () => {
  $('b-snd').onclick();
  focus();
};
addEventListener(
  'pointerdown',
  (e) => {
    wake();
    if (cold) {
      endCold();
      e.preventDefault();
      return;
    }
    if (e.target.closest?.('button')) tap();
    else if (e.target === cv && e.clientX > carX && e.clientX < carX + 240 * u && e.clientY > B - 110 * u) {
      horn();
      kick(190);
    }
  },
  true,
);
addEventListener(
  'keydown',
  () => {
    wake();
    endCold();
  },
  true,
);
addEventListener('click', wake, true);
$('b-go').onclick = drive;
$('f').onsubmit = (e) => {
  e.preventDefault();
  answer($('ans').value);
};
/* One share: the picture and the words go together. The picture is made ahead of time, because phones
   only open the share menu straight after a tap. */
let pic = null;
async function makePic() {
  const run = S;
  pic = null;
  await document.fonts?.ready;
  if (S !== run) return;
  const card = postcard();
  $('pic').src = card.toDataURL('image/png');
  $('pic').alt = `Your result: ${prize()?.[1] ?? 'still a yard'}, ${money(S.total)} in fares`;
  $('b-save').href = $('pic').src;
  card.toBlob((b) => {
    if (S === run && b) pic = new File([b], 'run-di-fare.png', { type: 'image/png' });
  }, 'image/png');
}
const openPic = () => {
  $('pm').textContent = '';
  $('pics').showModal();
  $('pics').scrollTop = 0;
};
$('b-share').onclick = async () => {
  const text = share(),
    all = { files: [pic], text };
  let can = false;
  try {
    can = !!pic && touch.matches && !!navigator.canShare?.(all);
  } catch {}
  if (!can) return openPic();
  try {
    await navigator.share(all);
  } catch (e) {
    if (e.name !== 'AbortError') openPic();
  }
};
$('b-words').onclick = async () => {
  try {
    await navigator.clipboard.writeText(share());
    $('pm').textContent = 'Copied. Paste it with the picture.';
  } catch {
    $('pm').textContent = share();
  }
};
$('b-px').onclick = () => $('pics').close();
setInterval(() => {
  const n = performance.now(),
    d = (n - last) / 1000;
  last = n;
  if (S.view !== 'play' || busy) return;
  S.left = Math.max(0, S.left - d);
  clock();
  if (!S.left) timeup();
}, 200);
setInterval(() => S.view === 'home' && !cold && homeText(), 20000);
addEventListener('resize', size);
document.fonts?.ready.then(size);
const start = (d) => {
  if (d?.f) {
    $('sq1').value = d.f[0];
    $('sa1').value = d.f[1];
  }
  if (d && d.S && (d.S.v === 5 || d.S.view === 'home')) {
    S = d.S;
    if (S.view === 'play') {
      cam = S.n * GAP;
      heads = crew(S.n);
      if (S.closed) leave(600);
    } else if (S.view === 'end') cam = 8 * GAP;
  }
  last = performance.now();
  if (S.view === 'home' && !d?.S && !still.matches) {
    cold = vt;
    T = 1;
  } else root.classList.remove('cold');
  snap = 1;
  draw(true);
  requestAnimationFrame(frame);
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S, f: [$('sq1').value, $('sa1').value] }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
