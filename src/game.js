// The game itself: state, the moving world, and the screens.
import { match } from './match.js';
import { pickDaily, dayNumber, untilNext, isoDay } from './daily.js';
import { CONFIG } from './config.js';
import { online, send, apply, fetchLive, fetchBoard, fetchCrew } from './cloud.js';
import { gameNo, cityFor, dareText, shareText, inviteText, readLink } from './share.js';
import { track } from './stats.js';
import { FRUIT, fruitSvg } from './fruit.js';
import { stampSvg, drawStamp, tally } from './passport.js';
import { PAY, SECS, ROUTES, TIERS, CODES, MARK } from './rules.js';
import { sound, hush, wake, tone, horn, ding, buzz, thud, whoosh, tap, clink, forward } from './audio.js';
import {
  c,
  useContext,
  pose,
  sky,
  SKY,
  mixc,
  box,
  cir,
  pa,
  rr,
  at,
  h1,
  palm,
  palmTrunk,
  palmCrown,
  palmFronds,
  hut,
  M,
  jet,
  ship,
  FOLK,
  person,
  taxi,
} from './art.js';

const $ = (i) => document.getElementById(i),
  money = (n) => '$' + n.toLocaleString('en-US');
// Share the address the player is on, unless this is a preview, an offline copy or the old vercel.app address.
const SITE =
  /^https:/.test(location.href) && window.top === window && !/claude|vercel\.app$/.test(location.host) ? location.host : CONFIG.SITE;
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
  GAP = 1500,
  ctx = cv.getContext('2d', { alpha: false }),
  fxCv = $('fx'),
  fxCtx = fxCv.getContext('2d');
useContext(ctx);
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
  board = [],
  plane = 0,
  heads = 0,
  T = 0.5,
  R = 1;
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

/* ---------- cached layers, sprites, pools and ambient life ---------- */
const TAU = Math.PI * 2,
  BKT_N = 4,
  /* one representative moment per time-of-day bucket (SKY[] index) */
  REP = [0.14, 0.42, 0.58, 0.9],
  MARK_ALL = MARK.map((m) => [...m, 'air']),
  CLOTH = ['#fff', '#ff8a5c', '#4cc3d9', '#ffd35c', '#f08bb4'],
  HUT_COL = ['#ff8a5c', '#4cc3d9', '#ffd35c', '#f08bb4', '#8fd18a'],
  HUT_ROOF = ['#b43b2b', '#28707f', '#7a4f7d'];
const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)],
  colRgb = (s) => (s[0] === '#' ? hexRgb(s) : s.match(/\d+/g).map(Number)),
  rgba = (col, a) => {
    const p = colRgb(col);
    return `rgba(${p[0]},${p[1]},${p[2]},${a})`;
  },
  mix2 = (a, b, k) => {
    const A = colRgb(a),
      C = colRgb(b);
    return `rgb(${Math.round(A[0] + (C[0] - A[0]) * k)},${Math.round(A[1] + (C[1] - A[1]) * k)},${Math.round(A[2] + (C[2] - A[2]) * k)})`;
  },
  mkCv = (w, h) => {
    const e = document.createElement('canvas');
    e.width = Math.max(1, Math.ceil(w));
    e.height = Math.max(1, Math.ceil(h));
    return e;
  },
  /* draw into an offscreen 2d context through the shared art context, then restore it */
  paint = (w, h, fn) => {
    const el = mkCv(w, h),
      x = el.getContext('2d'),
      prev = c;
    useContext(x);
    try {
      fn(x, el);
    } finally {
      useContext(prev);
    }
    return el;
  };
/* one palette per bucket, built once at startup: nothing here is ever recomputed per frame */
const PAL = REP.map((tt, k) => {
  const s = sky(tt);
  return {
    top: s[1],
    low: s[2],
    far: s[3],
    mid: s[4],
    sea: s[6],
    verge: s[7],
    road: s[8],
    shoulder: mix2('#d9cdb4', '#4a5270', Math.min(1, s[9] * 1.6)),
    tint: k < 3 ? '#c2502a' : '#0a1140',
    tintA: [0, 0, 0.14, 0.34][k],
    cloud: ['#fff7ea', '#ffffff', '#ffe4d0', '#93a0d2'][k],
    grassA: ['#3f8f42', '#2f8a40', '#4f8f3a', '#24544a'][k],
    grassB: ['#62b052', '#55b05c', '#7aa84a', '#356b58'][k],
    bird: ['#22344a', '#1f3248', '#2b2c4e', '#16203a'][k],
    sunRefl: ['#fff8dc', '#fff8dc', '#ffe2a8', '#c3ccff'][k],
    sun: k < 2 ? '#fffbe0' : '#fff0b8',
    moonCut: mix2(s[1], s[2], 0.3),
  };
});
/* reusable single-pass sprites, baked once at startup */
function radialCv(size, stops) {
  return paint(size, size, (x) => {
    const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
  });
}
function bakeSprites() {
  const S2 = 2,
    bake = (x0, y0, w, h, fn) =>
      paint(w * S2, h * S2, (x) => {
        x.scale(S2, S2);
        x.translate(-x0, -y0);
        fn();
      }),
    sp = {};
  sp.trunk = { x0: -16, y0: -124, w: 36, h: 130, cv: bake(-16, -124, 36, 130, palmTrunk) };
  sp.crown = { x0: -88, y0: -64, w: 178, h: 130, cv: bake(-88, -64, 178, 130, palmFronds) };
  sp.bush = {
    x0: -46,
    y0: -54,
    w: 100,
    h: 58,
    cv: bake(-46, -54, 100, 58, () => {
      cir(-20, -16, 22, '#2c8a4a');
      cir(8, -24, 26, '#37a05a');
      cir(30, -12, 18, '#2c8a4a');
      cir(-8, -30, 13, '#3f9f5c');
    }),
  };
  sp.jet = { x0: -104, y0: -52, w: 204, h: 92, cv: bake(-104, -52, 204, 92, jet) };
  sp.ship = { x0: -104, y0: -80, w: 212, h: 98, cv: bake(-104, -80, 212, 98, ship) };
  sp.lamp = {
    x0: -8,
    y0: -112,
    w: 40,
    h: 122,
    cv: bake(-8, -112, 40, 122, () => {
      box(0, -104, 3, 108, '#1b2744');
      box(0, -104, 22, 3, '#1b2744');
      box(-2, -106, 8, 3, '#1b2744');
      cir(20, -100, 4.2, '#fff0b0');
    }),
  };
  sp.huts = [];
  for (let col = 0; col < 5; col++)
    for (let roof = 0; roof < 3; roof++)
      sp.huts.push({
        x0: -64,
        y0: -102,
        w: 128,
        h: 106,
        cv: bake(-64, -102, 128, 106, () => {
          hut(HUT_COL[col], HUT_ROOF[roof], 0);
          box(16, -98, 11, 24, '#9a6248');
          box(24, -98, 3, 24, '#0003');
          box(14, -101, 15, 4, '#704637');
        }),
      });
  /* soft radial glows and shadows, all drawn stretched (never blurred per frame) */
  sp.glowWarm = radialCv(128, [0, 'rgba(255,242,196,0.95)', 0.35, 'rgba(255,220,140,0.42)', 1, 'rgba(255,200,100,0)']);
  sp.glowCool = radialCv(128, [0, 'rgba(228,238,255,0.8)', 0.4, 'rgba(180,200,255,0.3)', 1, 'rgba(160,180,255,0)']);
  sp.glowLamp = radialCv(96, [0, 'rgba(255,226,150,0.95)', 0.4, 'rgba(255,196,92,0.42)', 1, 'rgba(255,170,60,0)']);
  sp.shadow = radialCv(64, [0, 'rgba(0,0,0,0.62)', 0.55, 'rgba(0,0,0,0.36)', 1, 'rgba(0,0,0,0)']);
  sp.soft = radialCv(64, [0, 'rgba(255,255,255,0.55)', 0.5, 'rgba(255,255,255,0.2)', 1, 'rgba(255,255,255,0)']);
  sp.smoke = radialCv(64, [0, 'rgba(238,238,240,0.55)', 0.5, 'rgba(212,212,220,0.24)', 1, 'rgba(200,200,212,0)']);
  /* edge vignette, baked once and stretched over the frame at the end of each draw */
  sp.vignette = radialCv(256, [0, 'rgba(8,10,24,0)', 0.66, 'rgba(8,10,24,0)', 0.84, 'rgba(8,10,24,0.08)', 1, 'rgba(8,10,24,0.44)']);
  /* headlight cone: layered gradients widening out from the lamp */
  sp.beam = paint(256, 112, (x) => {
    const g = x.createLinearGradient(14, 0, 252, 0);
    g.addColorStop(0, 'rgba(255,241,176,0.5)');
    g.addColorStop(0.5, 'rgba(255,236,160,0.24)');
    g.addColorStop(1, 'rgba(255,236,160,0)');
    x.fillStyle = g;
    for (const [y0, y1] of [
      [0, 112],
      [20, 92],
      [36, 76],
    ]) {
      x.beginPath();
      x.moveTo(8, 56);
      x.lineTo(254, y0);
      x.lineTo(254, y1);
      x.closePath();
      x.fill();
    }
  });
  /* street-lamp glow cone, baked once */
  sp.lampCone = paint(112, 152, (x) => {
    const g = x.createLinearGradient(0, 4, 0, 150);
    g.addColorStop(0, 'rgba(255,233,163,0.55)');
    g.addColorStop(1, 'rgba(255,233,163,0)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(52, 6);
    x.lineTo(108, 148);
    x.lineTo(-4, 148);
    x.closePath();
    x.fill();
  });
  return sp;
}
const SPR = bakeSprites();
/* frozen / drifting cloud field: 3 parallax depths, all state pre-allocated */
const CLD = [
  { d: 0.03, yf: 0.16, s: 0.72, spd: 2.6, x0: 0.08, v: 0 },
  { d: 0.03, yf: 0.27, s: 0.58, spd: 3.2, x0: 0.62, v: 1 },
  { d: 0.06, yf: 0.36, s: 0.95, spd: 5.0, x0: 0.34, v: 2 },
  { d: 0.06, yf: 0.1, s: 0.84, spd: 5.8, x0: 0.84, v: 1 },
  { d: 0.1, yf: 0.42, s: 1.15, spd: 8.0, x0: 0.18, v: 0 },
  { d: 0.1, yf: 0.3, s: 1.0, spd: 9.2, x0: 0.55, v: 2 },
  { d: 0.1, yf: 0.5, s: 1.4, spd: 11.5, x0: 0.9, v: 1 },
];
/* offscreen static layers, one bucket at a time, rebuilt only when the bucket changes */
const LAYERS = [null, null, null, null];
let starCv = null,
  starW = 0,
  starH = 0,
  vigCv = null;
function bakeRidge(color, L, amp) {
  const S = 2,
    cw = Math.ceil(L * S),
    qTop = -6,
    qH = amp * 1.03 + 12,
    ch = Math.ceil(qH * S);
  return {
    L,
    qTop,
    qH,
    cv: paint(cw, ch, (x) => {
      x.fillStyle = color;
      x.beginPath();
      x.moveTo(0, ch);
      for (let px = 0; px <= cw; px += 2) {
        const ph = ((px / S) / L) * TAU,
          f = 0.5 + 0.28 * Math.sin(ph) + 0.16 * Math.sin(2 * ph + 1) + 0.07 * Math.sin(3 * ph + 2);
        x.lineTo(px, (-amp * f - qTop) * S);
      }
      x.lineTo(cw, ch);
      x.closePath();
      x.fill();
    }),
  };
}
function bakeCloud(color, v) {
  const d = [
    'M-18 20Q-34 18-32 4-28-12-10-12-4-36 20-36 42-36 48-18 74-20 76 2 78 18 62 20z',
    'M-30 18Q-48 16-46 2-40-10-24-8-18-24 6-24 26-24 34-10 54-14 72-14 74 4 72 16 56 18z',
    'M-52 14Q-66 12-62 2-54-6-38-4-28-14-6-14 14-14 26-6 46-8 62-8 66 4 60 14 42 14z',
  ][v];
  return {
    x0: -70,
    y0: -42,
    w: 152,
    h: 66,
    cv: paint(152 * 2, 66 * 2, (x) => {
      x.scale(2, 2);
      x.translate(70, 42);
      pa(d, color);
    }),
  };
}
function ensureBucket(k) {
  if (LAYERS[k]) return LAYERS[k];
  const pal = PAL[k],
    b = {};
  b.sky = paint(8, 256, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, pal.top);
    g.addColorStop(1, pal.low);
    x.fillStyle = g;
    x.fillRect(0, 0, 8, 256);
  });
  b.tint = paint(8, 256, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, rgba(pal.tint, 0));
    g.addColorStop(1, rgba(pal.tint, pal.tintA));
    x.fillStyle = g;
    x.fillRect(0, 0, 8, 256);
  });
  const haze = (col, a0, a1, a2) =>
    paint(8, 64, (x) => {
      const g = x.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, rgba(col, a0));
      g.addColorStop(0.55, rgba(col, a1));
      g.addColorStop(1, rgba(col, a2));
      x.fillStyle = g;
      x.fillRect(0, 0, 8, 64);
    });
  b.hazeFar = haze(mix2(pal.low, '#ffffff', 0.42), 0, 0.52, 0.16);
  b.hazeNear = haze(mix2(pal.low, k === 3 ? '#2c3c7c' : '#ffe9c4', 0.5), 0, 0.46, 0.3);
  b.far = bakeRidge(pal.far, 720, 150);
  b.mid = bakeRidge(pal.mid, 420, 92);
  b.ground = paint(180, 120, (x) => {
    x.scale(2, 2);
    x.fillStyle = pal.verge;
    x.fillRect(0, 0, 90, 5);
    x.fillStyle = pal.shoulder;
    x.fillRect(0, 5, 90, 9);
    x.fillStyle = pal.road;
    x.fillRect(0, 14, 90, 46);
    x.fillStyle = 'rgba(255,255,255,0.09)';
    x.fillRect(0, 14, 90, 1.5);
    x.fillStyle = '#ffd84a';
    x.fillRect(0, 42, 46, 4);
  });
  b.clouds = [0, 1, 2].map((v) => bakeCloud(pal.cloud, v));
  LAYERS[k] = b;
  return b;
}
function ensureStars() {
  if (starCv && starW === W && starH === H) return;
  starW = W;
  starH = H;
  const cw = Math.min(1400, Math.max(1, Math.ceil(W))),
    ch = Math.min(760, Math.max(1, Math.ceil(H * 0.55)));
  starCv = paint(cw, ch, () => {
    for (let i = 0; i < 60; i++) cir(h1(i) * cw, h1(i + 99) * ch, h1(i + 7) * 1.5 + 0.5, '#fff');
  });
}
/* ---------- static layer blits ---------- */
let G = 0,
  Z = 0,
  sunX = 0,
  sunY = 0,
  sunEl = 1,
  sunA = 0,
  moonA = 0,
  starA = 0,
  warmK = 0,
  headK = 0,
  cloudA = 0.85,
  shLen = 1,
  shA = 0.34,
  curBucket = -1,
  fadeFrom = -1,
  fadeT0 = 0;
function blitRidge(t, scroll, yBase, s, a) {
  const w = t.L * s,
    h = t.qH * s,
    y = yBase + t.qTop * s,
    ow = w + (a >= 1 ? 0.6 : 0);
  let x = -(((scroll % w) + w) % w);
  if (x > 0) x -= w;
  c.globalAlpha = a;
  for (; x < W; x += w) c.drawImage(t.cv, x, y, ow, h);
}
function drawSkyBase(k, a) {
  c.globalAlpha = a;
  c.drawImage(LAYERS[k].sky, 0, 0, W, Z);
  if (starA > 0) {
    c.globalAlpha = a * starA;
    c.drawImage(starCv, 0, 0, W, H * 0.55);
  }
  c.globalAlpha = 1;
}
function drawRidgeZone(k, a) {
  const b = LAYERS[k];
  blitRidge(b.far, cam * 0.06 * u, Z + 6 * u, u, a);
  c.globalAlpha = a;
  c.drawImage(b.hazeFar, 0, Z - 104 * u, W, 104 * u);
  blitRidge(b.mid, cam * 0.12 * u, Z + 8 * u, u, a);
  c.globalAlpha = a;
  c.drawImage(b.hazeNear, 0, Z - 56 * u, W, 56 * u);
  c.globalAlpha = 1;
}
function drawGroundBase(k, a) {
  const pal = PAL[k],
    b = LAYERS[k],
    tw = 90 * u,
    th = 60 * u,
    gy = G + 60 * u;
  c.globalAlpha = a;
  c.fillStyle = pal.sea;
  c.fillRect(0, Z, W, G - Z + 1);
  let x = -((((cam * u) % tw) + tw) % tw);
  if (x > 0) x -= tw;
  const ow = tw + (a >= 1 ? 0.6 : 0);
  for (; x < W; x += tw) c.drawImage(b.ground, x, G, ow, th);
  if (gy < H) {
    c.fillStyle = pal.road;
    c.fillRect(0, gy, W, H - gy);
  }
  c.drawImage(b.tint, 0, Z - 60 * u, W, H - Z + 60 * u);
  c.globalAlpha = 1;
}
/* soft ground shadow that shifts away from the sun and stretches as it drops */
function groundShadow(x, y, w, h) {
  const az = clamp((sunX - x) / (W * 0.5), -1, 1);
  c.save();
  c.translate(x - az * w * 0.16, y);
  c.transform(1, 0, az * (shLen - 0.9) * 0.4, 1, 0, 0);
  c.globalAlpha = shA * (1 - 0.3 * Math.abs(az));
  c.drawImage(SPR.shadow, -w * 0.5, -h * 0.5, w, h);
  c.restore();
}
/* traveling gust wave: a second, slower swell inside the first keeps it from looking like a metronome */
const gust = (x, t) => {
  const s = 0.5 + 0.5 * Math.sin(x * 0.0042 - t * 1.9 + 0.55 * Math.sin(x * 0.0011 + t * 0.35));
  return s * s;
};
function laundry(x, y, sc, i, t, motion) {
  const ax = x + 64 * sc,
    bx = x + 116 * sc,
    top = y - 52 * sc,
    sag = y - 40 * sc;
  c.fillStyle = '#7a5230';
  c.fillRect(ax - 1.5 * sc, top - 2 * sc, 3 * sc, 54 * sc);
  c.fillRect(bx - 1.5 * sc, top - 2 * sc, 3 * sc, 54 * sc);
  c.strokeStyle = '#f4ead2';
  c.lineWidth = Math.max(1, 1.4 * sc);
  c.beginPath();
  c.moveTo(ax, top);
  c.quadraticCurveTo((ax + bx) * 0.5, sag, bx, top);
  c.stroke();
  const g = gust(i * 130 + 90, t);
  for (let j = 0; j < 3; j++) {
    const k = (j + 0.9) / 3.4,
      cx = ax + (bx - ax) * k,
      cy = top + (sag - top) * 2 * k * (1 - k),
      ang = (Math.sin(t * 2.4 + i + j * 1.4) * 0.16 + (g - 0.25) * 0.42) * motion,
      cw = (j === 1 ? 9 : 11) * sc,
      chh = (j === 1 ? 17 : 20) * sc;
    c.save();
    c.translate(cx, cy);
    c.rotate(ang);
    c.fillStyle = CLOTH[(i * 2 + j) % CLOTH.length];
    c.fillRect(-cw * 0.5, 0, cw, chh);
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.fillRect(cw * 0.18, 0, cw * 0.32, chh);
    c.restore();
  }
}
function chimney(x, y, sc, i, t) {
  const sx = x + 21.5 * sc,
    sy = y - 96 * sc,
    ph = (t * 0.2 + h1(i + 23)) % 1;
  for (let j = 0; j < 5; j++) {
    const k = (ph + j / 5) % 1,
      px = sx + (k * 26 + Math.sin(k * 5 + j * 1.3 + t * 0.8) * 6) * sc,
      py = sy - k * 82 * sc,
      r = (4.5 + k * 13) * sc;
    c.globalAlpha = Math.sin(Math.min(1, k * 3.2) * Math.PI * 0.5) * (1 - k) * 0.6;
    c.drawImage(SPR.smoke, px - r, py - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
}
/* ---------- birds, dust and the home-screen ambient show ---------- */
const BIRDS = [],
  DUST = [];
for (let i = 0; i < 16; i++) BIRDS.push({ on: 0, pk: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, age: 0, life: 1, ph: 0, sc: 1 });
for (let i = 0; i < 32; i++) DUST.push({ on: 0, x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 0, r: 1 });
let ambType = -1,
  ambStart = 0,
  ambDur = 0,
  ambSeed = 0,
  ambNext = 0,
  lastAmb = -1,
  homeLive = 0,
  birdNext = 0,
  dustAcc = 0;
function newBird() {
  for (let i = 0; i < BIRDS.length; i++) if (!BIRDS[i].on) return BIRDS[i];
  return null;
}
function crossFlock() {
  const dir = Math.random() < 0.5 ? 1 : -1,
    n = 2 + Math.floor(Math.random() * 3),
    by = Z * (0.3 + Math.random() * 0.22);
  for (let k = 0; k < n; k++) {
    const b = newBird();
    if (!b) break;
    b.on = 1;
    b.pk = 0;
    b.ph = Math.random() * 6.28;
    b.sc = u * (0.55 + Math.random() * 0.32);
    b.age = 0;
    b.x = dir > 0 ? -40 * u - k * 22 * u : W + 40 * u + k * 22 * u;
    b.y = by + (k - n / 2) * 11 * u + (Math.random() - 0.5) * 10 * u;
    b.vx = dir * (62 + Math.random() * 38) * u;
    b.vy = 0;
    b.g = 0;
    b.life = (W + 260 * u) / Math.abs(b.vx) + 0.2;
  }
}
function liftFlock() {
  const wTarget = cam - carX / u + (W / u) * (0.28 + Math.random() * 0.44);
  let i = Math.round(wTarget / 130);
  if (h1(i) >= 0.5) i++;
  const bx = carX + (i * 130 - cam) * u,
    sc = u * (0.8 + h1(i + 5) * 0.35),
    cx = bx + 9 * sc,
    cy = G + 2 * u - 118 * sc;
  for (let k = 0; k < 5; k++) {
    const b = newBird();
    if (!b) break;
    b.on = 1;
    b.pk = 1;
    b.ph = Math.random() * 6.28;
    b.sc = u * (0.6 + Math.random() * 0.28);
    b.age = -k * 0.09;
    b.x = cx + (Math.random() - 0.5) * 34 * sc;
    b.y = cy + (Math.random() - 0.5) * 22 * sc;
    b.vx = (55 + Math.random() * 75) * u;
    b.vy = -(64 + Math.random() * 52) * u;
    b.g = 48 * u;
    b.life = 2.7 + Math.random() * 0.8;
  }
}
function updateBirds(step) {
  for (let i = 0; i < BIRDS.length; i++) {
    const b = BIRDS[i];
    if (!b.on) continue;
    b.age += step;
    b.x += b.vx * step;
    if (b.pk) {
      b.vy += b.g * step;
      b.y += b.vy * step;
    }
    if (b.age > b.life || b.x < -140 * u || b.x > W + 140 * u) b.on = 0;
  }
}
function drawBirds(k) {
  let drawn = false;
  for (let i = 0; i < BIRDS.length; i++) {
    const b = BIRDS[i];
    if (!b.on || b.age < 0) continue;
    if (!drawn) {
      c.lineCap = 'round';
      c.strokeStyle = PAL[k].bird;
      drawn = true;
    }
    const fl = Math.sin(b.age * 15 + b.ph) * 5.2,
      sc = b.sc;
    c.save();
    c.translate(b.x, b.y + (b.pk ? 0 : Math.sin(b.age * 1.7 + b.ph) * 4.5 * sc));
    c.scale(b.vx < 0 ? -sc : sc, sc);
    c.globalAlpha = b.pk ? clamp(1.4 - b.age / b.life, 0, 1) * 0.9 : 0.85;
    c.lineWidth = 2.1;
    c.beginPath();
    c.moveTo(-10, -fl);
    c.quadraticCurveTo(-4, -3, 0, 0);
    c.quadraticCurveTo(4, -3, 10, -fl);
    c.stroke();
    c.restore();
  }
}
function updateDust(step, sp) {
  if (sp > 300 && !still.matches) {
    dustAcc += step * Math.min(26, (sp - 260) / 55);
    while (dustAcc >= 1) {
      dustAcc -= 1;
      let d = null;
      for (let i = 0; i < DUST.length; i++)
        if (!DUST[i].on) {
          d = DUST[i];
          break;
        }
      if (!d) break;
      d.on = 1;
      d.age = 0;
      d.life = 0.5 + Math.random() * 0.45;
      d.x = carX + offX - (10 + Math.random() * 26) * u;
      d.y = B - (17 + Math.random() * 7) * u;
      d.vx = (-(30 + Math.random() * 50) + sp * 0.04) * u;
      d.vy = -(10 + Math.random() * 22) * u;
      d.r = (5 + Math.random() * 6) * u;
    }
  }
  for (let i = 0; i < DUST.length; i++) {
    const d = DUST[i];
    if (!d.on) continue;
    d.age += step;
    if (d.age >= d.life) {
      d.on = 0;
      continue;
    }
    d.x += d.vx * step;
    d.y += d.vy * step;
    d.vy += 26 * u * step;
    d.vx *= 1 - step * 1.6;
    d.r += step * 12 * u;
  }
}
function drawDust() {
  for (let i = 0; i < DUST.length; i++) {
    const d = DUST[i];
    if (!d.on) continue;
    const k = d.age / d.life;
    c.globalAlpha = 0.34 * (1 - k) * Math.min(1, k * 6);
    c.drawImage(SPR.soft, d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
  }
  c.globalAlpha = 1;
}
function drawAmbPlane(ms) {
  const k = clamp((ms - ambStart) / ambDur, 0, 1),
    A = Z * 0.55,
    s = u * 0.36,
    sp = SPR.jet,
    up = ambSeed < 0.5;
  let x, y, r, flip = 1;
  if (up) {
    x = W * (0.04 + 0.36 * (ambSeed / 0.5)) + k * W * 0.6;
    y = Z - 14 * u - Math.pow(k, 1.55) * A;
    r = -Math.atan2(1.55 * Math.pow(k, 0.55) * A, W * 0.6) * 0.85;
  } else {
    x = W * (0.97 - 0.08 * ((ambSeed - 0.5) / 0.5)) - k * W * 0.62;
    y = Z - 14 * u - Math.pow(1 - k, 1.6) * A;
    r = Math.atan2(1.6 * Math.pow(1 - k, 0.6) * A, W * 0.62) * 0.85;
    flip = -1;
  }
  c.save();
  c.translate(x, y);
  c.rotate(r);
  c.scale(flip * s, s);
  c.globalAlpha = Math.pow(Math.sin(Math.PI * k), 0.3);
  c.drawImage(sp.cv, sp.x0, sp.y0, sp.w, sp.h);
  c.restore();
  c.globalAlpha = 1;
}
function startAmbient(ms) {
  let pick = Math.floor(Math.random() * 3);
  if (pick === lastAmb) pick = (pick + 1 + Math.floor(Math.random() * 2)) % 3;
  lastAmb = pick;
  ambType = pick;
  ambStart = ms;
  ambSeed = Math.random();
  ambDur = pick === 0 ? 5200 : pick === 1 ? 2500 : 3600;
  if (pick === 2) liftFlock();
}
function life(rd, ms) {
  const step = Math.min(rd, 0.05);
  if (S.view === 'home' && !cold) {
    if (!homeLive) {
      homeLive = 1;
      ambType = -1;
      ambNext = ms + 3200 + Math.random() * 2400;
      birdNext = ms + 1500 + Math.random() * 2500;
    }
    if (!still.matches && !document.hidden) {
      if (ambType < 0 && ms >= ambNext) startAmbient(ms);
      else if (ambType >= 0 && ms - ambStart >= ambDur) {
        ambType = -1;
        ambNext = ms + 3400 + Math.random() * 3400;
      }
      if (ms >= birdNext) {
        if (T < 0.76) crossFlock();
        birdNext = ms + 6500 + Math.random() * 7000;
      }
    } else if (ambType >= 0) {
      ambType = -1;
      ambNext = ms + 3000;
    }
  } else {
    homeLive = 0;
    ambType = -1;
  }
  if (still.matches && ambType >= 0) ambType = -1;
  updateBirds(step);
  updateDust(step, Math.abs(vel));
}
/* the taxi roof rack, filled in place so the render loop allocates nothing for it */
const LOAD = [
  [0, 0],
  [0, 0],
  [0, 0],
  [0, 0],
  [0, 0],
  [0, 0],
  [0, 0],
  [0, 0],
];
function loadInto(ms) {
  if (S.view === 'home') {
    for (let i = 0; i < 8; i++) {
      LOAD[i][0] = i < 4 ? i + 1 : 0;
      LOAD[i][1] = 0;
    }
    return LOAD;
  }
  let n = 0;
  for (let i = 0; i < S.log.length && n < 8; i++) {
    const r = S.log[i]?.[0]?.[1] ?? 0;
    if (!r) continue;
    const k = drop && i === S.n && !still.matches ? clamp((ms - drop) / 560, 0, 1) : 1;
    LOAD[n][0] = r;
    LOAD[n][1] = k < 0.7 ? 150 * (1 - (k / 0.7) ** 2) : 12 * Math.sin(((k - 0.7) / 0.3) * Math.PI);
    n++;
  }
  for (let i = n; i < 8; i++) {
    LOAD[i][0] = 0;
    LOAD[i][1] = 0;
  }
  return LOAD;
}
function size() {
  const r = Math.min(devicePixelRatio || 1, 2);
  R = r;
  W = innerWidth;
  H = innerHeight;
  cv.width = W * r;
  cv.height = H * r;
  ctx.setTransform(r, 0, 0, r, 0, 0);
  useContext(ctx);
  /* vignette baked at exact device resolution once per resize, then blitted 1:1 with no scaling */
  vigCv = paint(cv.width, cv.height, (x) => {
    x.drawImage(SPR.vignette, -cv.width * 0.18, -cv.height * 0.26, cv.width * 1.36, cv.height * 1.52);
  });
  fxCv.width = W * r;
  fxCv.height = H * r;
  fxCtx.setTransform(r, 0, 0, r, 0, 0);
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
function worldX(w) {
  return carX + (w - cam) * u;
}
function findBoard(n, i) {
  for (let k = 0; k < board.length; k++) if (board[k].n === n && board[k].i === i) return board[k];
  return undefined;
}
let pt = 0, vel = 0;
function frame(real) {
  requestAnimationFrame(frame);
  const rd = clamp((real - pt) / 1000, 0, 0.1);
  pt = real;
  if (document.hidden) return;
  const dt = rd * (real < freeze ? 0.04 : 1);
  vt += dt * 1000;
  const ms = vt,
    t = still.matches ? 0 : ms / 1000,
    motion = still.matches ? 0.25 : 1;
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

  /* ---- time-of-day bucket: cached layers swap (and cross-fade) only when this changes ---- */
  G = B - 58 * u;
  Z = G - 46 * u;
  const bk = T < 0.3 ? 0 : T < 0.55 ? 1 : T < 0.78 ? 2 : 3;
  if (bk !== curBucket) {
    ensureBucket(bk);
    if (curBucket >= 0) {
      fadeFrom = curBucket;
      fadeT0 = ms;
    }
    curBucket = bk;
  }
  let fadeB = 0;
  if (fadeFrom >= 0) {
    fadeB = clamp((ms - fadeT0) / 420, 0, 1);
    if (fadeB >= 1 || fadeFrom === curBucket) {
      fadeFrom = -1;
      fadeB = 0;
    }
  }
  const fading = fadeFrom >= 0,
    P = PAL[bk];
  starA = clamp((T - 0.7) / 0.3, 0, 1);
  warmK = clamp((T - 0.62) / 0.14, 0, 1);
  moonA = clamp((T - 0.66) / 0.1, 0, 1);
  headK = clamp((T - 0.58) / 0.12, 0, 1);
  cloudA = 0.24 + 0.61 * (1 - clamp((T - 0.58) / 0.14, 0, 1));
  const night = T > 0.68;
  sunA = T < 0.86 ? clamp((0.86 - T) / 0.06, 0, 1) : 0;
  sunEl = Math.sin(Math.PI * Math.min(1, 0.18 + T * 0.98));
  sunY = Z - Z * 0.72 * sunEl;
  sunX = W * (0.2 + T * 0.62);
  if (starA > 0) ensureStars();
  const dayL = 1 - clamp((T - 0.72) / 0.14, 0, 1);
  shLen = 1 + 1.55 * (1 - clamp(sunEl, 0, 1)) * (0.3 + 0.7 * dayL);
  shA = 0.34 * dayL + 0.1;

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

  /* ---- cached backdrop: sky, stars, ridges, sea, road, tint (old + new while a bucket change fades) ---- */
  if (fading) drawSkyBase(fadeFrom, 1);
  drawSkyBase(bk, fading ? fadeB : 1);

  /* ---- sky life ---- */
  if (sunA > 0) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.55 * sunA;
    const gr = 190 * u;
    c.drawImage(SPR.glowWarm, sunX - gr, sunY - gr, gr * 2, gr * 2);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = sunA;
    c.fillStyle = P.sun;
    c.beginPath();
    c.arc(sunX, sunY, 34 * u, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
  }
  if (moonA > 0) {
    const mx = W * 0.8,
      my = Z * 0.3;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.4 * moonA;
    const mr = 96 * u;
    c.drawImage(SPR.glowCool, mx - mr, my - mr, mr * 2, mr * 2);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = moonA;
    c.fillStyle = '#fff6d5';
    c.beginPath();
    c.arc(mx, my, 24 * u, 0, TAU);
    c.fill();
    c.fillStyle = P.moonCut;
    c.beginPath();
    c.arc(mx + 9 * u, my - 5 * u, 21 * u, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
  }
  c.globalAlpha = cloudA;
  {
    const cw = W + 340 * u,
      ccs = LAYERS[bk].clouds;
    for (let i = 0; i < CLD.length; i++) {
      const cd = CLD[i],
        sp = ccs[cd.v],
        x = ((((cd.x0 * cw + t * cd.spd * u - cam * cd.d * u) % cw) + cw) % cw) - 170 * u,
        y = Z * cd.yf + Math.sin(t * 0.4 + i) * 3 * u,
        s = cd.s * u;
      c.drawImage(sp.cv, x + sp.x0 * s, y + sp.y0 * s, sp.w * s, sp.h * s);
    }
  }
  c.globalAlpha = 1;
  if (ambType === 0) drawAmbPlane(ms);

  if (fading) drawRidgeZone(fadeFrom, 1);
  drawRidgeZone(bk, fading ? fadeB : 1);
  if (fading) drawGroundBase(fadeFrom, 1);
  drawGroundBase(bk, fading ? fadeB : 1);

  /* ---- living sea ---- */
  if (sunA > 0) {
    c.fillStyle = P.sunRefl;
    const rows = 9,
      span = G - Z - 10 * u;
    for (let j = 0; j < rows; j++) {
      const f = j / (rows - 1),
        y = Z + 5 * u + f * span,
        w = (10 + 46 * Math.sin(Math.PI * Math.min(1, f * 0.85 + 0.12))) * u * (0.72 + 0.28 * Math.sin(t * 2.3 + j * 1.9)),
        ox = Math.sin(t * 1.7 + j * 2.3) * (4 + f * 9) * u;
      c.globalAlpha = sunA * (0.5 - f * 0.38) * (0.62 + 0.38 * Math.sin(t * 3.1 + j * 2.7));
      c.fillRect(sunX + ox - w * 0.5, y, w, 2.4 * u);
    }
    c.globalAlpha = 1;
  }
  c.fillStyle = '#ffffff';
  c.globalAlpha = 0.38;
  {
    const sw = W + 80;
    for (let i = 0; i < 16; i++) {
      const x = ((((h1(i) * sw - cam * 0.2 * u + Math.sin(t + i) * 8) % sw) + sw) % sw) - 40;
      c.fillRect(x, Z + 5 * u + h1(i + 40) * (G - Z) * 0.6, (16 + h1(i + 8) * 34) * u, 2.5 * u);
    }
  }
  c.globalAlpha = 1;
  {
    const shipW = W + 400 * u,
      shipX = ((((W * 0.7 - cam * 0.16 * u) % shipW) + shipW) % shipW) - 200 * u,
      sc = u * 0.55,
      bob = Math.sin(t * 0.8) * 2.2 * sc,
      wy = Z + 7 * u;
    c.fillStyle = '#ffffff';
    c.globalAlpha = 0.42;
    for (let j = 0; j < 4; j++) {
      const ph = (t * 9 + j * 14) % 56,
        wx = shipX - (104 + j * 18 + ph) * sc;
      c.fillRect(wx, wy + bob - 0.5 + Math.sin(t * 2 + j) * 1.2 * sc, (16 + j * 5) * sc, 1.8 * sc);
    }
    c.globalAlpha = 1;
    c.save();
    c.translate(shipX, wy + bob);
    c.rotate(Math.sin(t * 0.6 + 1) * 0.022);
    c.drawImage(SPR.ship.cv, SPR.ship.x0 * sc, SPR.ship.y0 * sc, SPR.ship.w * sc, SPR.ship.h * sc);
    c.restore();
    for (let j = 0; j < 3; j++) {
      const k = (((t * 0.22 + j / 3) % 1) + 1) % 1,
        px = shipX + (16 - k * 34) * sc + Math.sin(k * 5 + t * 1.2 + j) * 4 * sc,
        py = wy + bob - (66 + k * 46) * sc,
        r = (5 + k * 11) * sc;
      c.globalAlpha = (1 - k) * 0.5 * (0.45 + 0.55 * cloudA);
      c.drawImage(SPR.smoke, px - r, py - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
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
  drawBirds(bk);

  /* ---- roadside world ---- */
  const ms2 = S.view === 'home' ? null : MARK_ALL[S.route || 0],
    i0 = Math.floor((cam - carX / u - 200) / 130),
    i1 = Math.ceil((cam + W / u + 200) / 130);
  if (warmK > 0.01) {
    for (let i = i0; i <= i1; i++) {
      if (i % 4 !== 0) continue;
      const lx = worldX(i * 130 + 40);
      if (lx < -100 * u || lx > W + 100 * u) continue;
      const fl = 0.84 + 0.16 * Math.sin(t * 3.1 + i * 1.7) * Math.sin(t * 1.3 + i),
        cs = u * 0.94;
      c.globalAlpha = warmK * clamp(fl, 0, 1);
      c.drawImage(SPR.lamp.cv, lx + SPR.lamp.x0 * u, G + SPR.lamp.y0 * u, SPR.lamp.w * u, SPR.lamp.h * u);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = warmK * 0.8 * fl;
      c.drawImage(SPR.lampCone, lx + 20 * u - 52 * cs, G - 100 * u - 6 * cs, 112 * cs, 152 * cs);
      c.globalAlpha = warmK * 0.85 * fl;
      c.drawImage(SPR.glowLamp, lx + 20 * u - 34 * u, G - 100 * u - 34 * u, 68 * u, 68 * u);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    }
  }
  for (let i = i0; i <= i1; i++) {
    const w = i * 130,
      r = h1(i),
      near = ms2 && Math.abs(w - Math.round(w / GAP) * GAP - 190) < 330;
    if (near) continue;
    const gx = worldX(w);
    if (gx < -190 * u || gx > W + 190 * u) continue;
    const sc = u * (0.8 + h1(i + 5) * 0.35),
      by = G + 2 * u;
    if (r < 0.5) {
      const sw = (Math.sin(t * 1.25 + i * 1.7) * 0.032 + (gust(w, t) - 0.25) * 0.13) * motion;
      groundShadow(gx + 4 * sc, by, 104 * sc * (0.85 + 0.35 * shLen), 16 * sc);
      c.drawImage(SPR.trunk.cv, gx + SPR.trunk.x0 * sc, by + SPR.trunk.y0 * sc, SPR.trunk.w * sc, SPR.trunk.h * sc);
      c.save();
      c.translate(gx + 9 * sc, by - 117 * sc);
      c.rotate(sw);
      c.drawImage(SPR.crown.cv, SPR.crown.x0 * sc, SPR.crown.y0 * sc, SPR.crown.w * sc, SPR.crown.h * sc);
      c.restore();
    } else if (r < 0.82) {
      const hv = SPR.huts[Math.floor(h1(i + 2) * 5) * 3 + Math.floor(h1(i + 4) * 3)];
      groundShadow(gx + 6 * sc, by, 146 * sc * (0.85 + 0.3 * shLen), 19 * sc);
      c.drawImage(hv.cv, gx + hv.x0 * sc, by + hv.y0 * sc, hv.w * sc, hv.h * sc);
      if (warmK > 0.01) {
        const fl = 0.78 + 0.22 * Math.sin(t * 5.3 + i * 2.1) * Math.sin(t * 1.9 + i * 0.7),
          gs = 62 * sc;
        c.fillStyle = '#ffe08a';
        c.globalAlpha = warmK * clamp(0.86 + fl * 0.14, 0, 1);
        c.fillRect(gx - 36 * sc, by - 38 * sc, 18 * sc, 16 * sc);
        c.fillRect(gx + 22 * sc, by - 38 * sc, 18 * sc, 16 * sc);
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = warmK * fl * 0.72;
        c.drawImage(SPR.glowLamp, gx - 27 * sc - gs, by - 30 * sc - gs, gs * 2, gs * 2);
        c.drawImage(SPR.glowLamp, gx + 31 * sc - gs, by - 30 * sc - gs, gs * 2, gs * 2);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
      }
      if (Math.floor(h1(i + 13) * 5) === 0) laundry(gx, by, sc, i, t, motion);
      if (Math.floor(h1(i + 17) * 4) === 0) chimney(gx, by, sc, i, t);
    } else {
      groundShadow(gx, by, 96 * sc * (0.85 + 0.3 * shLen), 13 * sc);
      c.drawImage(SPR.bush.cv, gx + SPR.bush.x0 * sc, by + SPR.bush.y0 * sc, SPR.bush.w * sc, SPR.bush.h * sc);
    }
  }
  if (ms2) {
    for (let i = 0; i < ms2.length; i++) {
      const x = worldX(i * GAP + 185);
      if (x > -300 * u && x < W + 300 * u) {
        const psc = u * 0.95,
          sw = (Math.sin(t * 1.2 + i * 1.9) * 0.03 + (gust(i * GAP + 35, t) - 0.25) * 0.12) * motion,
          pxx = x - 150 * u,
          pyy = G + 2 * u;
        groundShadow(pxx + 4 * psc, pyy, 102 * psc * (0.85 + 0.35 * shLen), 16 * psc);
        c.drawImage(SPR.trunk.cv, pxx + SPR.trunk.x0 * psc, pyy + SPR.trunk.y0 * psc, SPR.trunk.w * psc, SPR.trunk.h * psc);
        c.save();
        c.translate(pxx + 9 * psc, pyy - 117 * psc);
        c.rotate(sw);
        c.drawImage(SPR.crown.cv, SPR.crown.x0 * psc, SPR.crown.y0 * psc, SPR.crown.w * psc, SPR.crown.h * psc);
        c.restore();
        groundShadow(x, pyy, 270 * u * (0.8 + 0.3 * shLen), 22 * u);
        const lsc = u * (ms2[i] === 'air' ? 0.9 : 1.05);
        c.save();
        c.translate(x, pyy);
        c.scale(lsc, lsc);
        M[ms2[i]](night, t);
        c.restore();
      }
    }
  }
  /* roadside grass: every blade bends with the same traveling gust wave */
  {
    const step = 52,
      j0 = Math.floor((cam - carX / u - 60) / step),
      j1 = Math.ceil((cam + W / u + 60) / step);
    c.lineCap = 'round';
    c.lineWidth = Math.max(1.1, 1.7 * u);
    for (let j = j0; j <= j1; j++) {
      const w = j * step + h1(j + 3) * 22,
        gx = worldX(w);
      if (gx < -20 * u || gx > W + 20 * u) continue;
      const gy = G + (7.5 + h1(j +5) * 5.5) * u,
        g = gust(w + 31, t),
        bend = ((g - 0.28) * 1.15 + Math.sin(t * 2.1 + j * 1.3) * 0.14) * motion,
        th = (9 + h1(j + 9) * 9) * u;
      c.strokeStyle = j & 1 ? P.grassB : P.grassA;
      c.beginPath();
      for (let b = 0; b < 3; b++) {
        const rx = gx + (b - 1) * 2.6 * u;
        c.moveTo(rx, gy);
        c.quadraticCurveTo(
          rx + bend * th * 0.3,
          gy - th * 0.62,
          rx + bend * th * (0.85 + b * 0.12) + (b - 1) * 3.2 * u,
          gy - th * (0.72 + 0.28 * h1(j + b + 11)),
        );
      }
      c.stroke();
    }
  }
  if (ms2 && S.view === 'play') {
    const n0 = S.n;
    for (let n = n0; n <= Math.min(7, n0 + 1); n++) {
      const used = n === n0 ? crew(n) : 0;
      for (let i = 3; i >= 0; i--) {
        const an = findBoard(n, i);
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
        const x = worldX(w + wob);
        if (x > -40 * u && x < W + 40 * u) {
          c.save();
          c.translate(x, G + (15 - hop) * u);
          c.scale(u, u);
          person(f, t + i, !!an || off, !an && !off && (ms < cheer || (i === 0 && !busy)));
          c.restore();
        }
      }
    }
  }
  if (warmK > 0.05) {
    c.fillStyle = '#d9ff6a';
    for (let i = 0; i < 14; i++) {
      const w = W + 40,
        x = ((((h1(i) * w - cam * u + Math.sin(t * 0.7 + i) * 20) % w) + w) % w) - 20,
        y = G - (8 + h1(i + 9) * 70) * u + Math.cos(t + i) * 8,
        a = Math.max(0, Math.sin(t * 1.8 + i * 2.3)) * warmK;
      c.globalAlpha = a;
      c.beginPath();
      c.arc(x, y, 2.4 * u, 0, TAU);
      c.fill();
      c.globalAlpha = a * 0.25;
      c.beginPath();
      c.arc(x, y, 7 * u, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  const sp = Math.abs(vel),
    bo = still.matches ? 0 : sp > 40 ? Math.sin(ms * 0.045) * 1.3 : Math.sin(ms * 0.02) * 0.35;
  if (sp > 900 && !still.matches) {
    c.fillStyle = '#ffffff';
    c.globalAlpha = Math.min(0.5, (sp - 900) / 2200);
    for (let i = 0; i < 14; i++) {
      const w = W + 300,
        x = w - ((h1(i) * w + ms * (1.5 + h1(i + 3))) % w) - 150;
      c.fillRect(x, h1(i + 6) * B, (60 + h1(i) * 110) * u, 2.5);
    }
    c.globalAlpha = 1;
  }
  drawDust();

  /* ---- taxi: soft shadow, pre-baked headlight cone, then the live art ---- */
  const tsc = 0.8 * u,
    ax = carX + offX,
    ay = B - 111 * u,
    hornK = ambType === 1 ? clamp((ms - ambStart) / ambDur, 0, 1) : -1,
    flashA = hornK >= 0 ? Math.pow(Math.abs(Math.sin(hornK * Math.PI * 2)), 2) * (1 - 0.2 * hornK) : 0,
    beamA = clamp(headK * 0.95 + flashA * 0.85, 0, 1);
  groundShadow(ax + 120 * u, B - 8 * u, 318 * u * (0.9 + 0.25 * shLen), 28 * u);
  c.save();
  c.translate(ax, ay);
  c.scale(tsc, tsc);
  if (beamA > 0.01) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = beamA;
    c.drawImage(SPR.beam, 288, 44, 232, 84);
    if (flashA > 0.01) {
      c.globalAlpha = flashA * 0.8;
      c.drawImage(SPR.glowWarm, 180, -38, 220, 220);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }
  c.translate(0, 14);
  taxi(t, cam / 17, bo, T, S.view === 'play' ? heads : S.view === 'home' ? 3 : 0, S.view === 'play' ? S.n * 3 : 2, loadInto(ms));
  c.restore();
  if (hornK >= 0) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = '#fff3b0';
    const ox = ax + 300 * tsc,
      oy = ay + 76 * tsc;
    for (let q = 0; q < 3; q++) {
      const rk = hornK * 2.1 - q * 0.3;
      if (rk <= 0 || rk >= 1) continue;
      c.globalAlpha = (1 - rk) * (1 - rk) * 0.55;
      c.lineWidth = (2.8 - rk * 1.5) * u;
      c.beginPath();
      c.arc(ox, oy, (22 + rk * 150) * u, -0.5, 0.5);
      c.stroke();
    }
    c.restore();
  }
  if (plane) {
    const k = still.matches ? 0.45 : Math.min(1, (ms - plane) / 6000),
      px = -120 * u + (W + 320 * u) * k,
      py = G - 60 * u - G * 0.62 * Math.max(0, k - 0.12) * 1.1,
      ps = u * 1.05,
      spj = SPR.jet;
    c.save();
    c.translate(px, py);
    c.rotate(-0.2 * Math.min(1, k * 5));
    c.scale(ps, ps);
    c.drawImage(spj.cv, spj.x0, spj.y0, spj.w, spj.h);
    c.restore();
  }
  c.restore();
  /* edge vignette over the whole viewport, then the pooled screen-space effects */
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.drawImage(vigCv, 0, 0);
  c.restore();
  effects(rd);
  life(rd, ms);
}
/* coins burst from the taxi, then fly into the fare counter */
const FXP = [],
  CONF = ['#0a8f47', '#ffcf1a', '#0d1b2a', '#ffcf1a', '#dd2035'];
for (let i = 0; i < 420; i++)
  FXP.push({ on: 0, conf: 0, a: 0, l: 0, x: 0, y: 0, vx: 0, vy: 0, dx: 0, dy: 0, d: 0, tx: 0, ty: 0, r: 0, w: 0, c: '' });
let fxN = 0,
  fxCur = 0,
  fxOn = 0,
  coinK = 0;
function clearFx() {
  for (let i = 0; i < FXP.length; i++) FXP[i].on = 0;
  fxN = 0;
}
function takeFx() {
  for (let n = 0; n < FXP.length; n++) {
    const i = (fxCur + n) % FXP.length;
    if (!FXP[i].on) {
      fxCur = (i + 1) % FXP.length;
      fxN++;
      return FXP[i];
    }
  }
  return null;
}
function effects(rd) {
  const f = fxCtx;
  if (!fxN) {
    if (fxOn) {
      f.clearRect(0, 0, W, H);
      fxOn = 0;
    }
    return;
  }
  fxOn = 1;
  f.clearRect(0, 0, W, H);
  for (let i = 0; i < FXP.length; i++) {
    const p = FXP[i];
    if (!p.on) continue;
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
      if (p.a >= p.l || p.y >= H + 20) {
        p.on = 0;
        fxN--;
      }
      continue;
    }
    if (p.a < 0) continue;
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
    f.ellipse(x, y + 2, r * w + 1.5, r + 1, 0, 0, TAU);
    f.fill();
    f.fillStyle = '#ffd338';
    f.beginPath();
    f.ellipse(x, y, r * w, r, 0, 0, TAU);
    f.fill();
    f.fillStyle = '#fff3b0';
    f.beginPath();
    f.ellipse(x - r * w * 0.25, y - r * 0.2, r * w * 0.3, r * 0.45, 0, 0, TAU);
    f.fill();
    if (h >= 1) {
      clink(coinK++ % 16);
      const q = $('cash');
      q.classList.remove('hit');
      q.offsetWidth;
      q.classList.add('hit');
      p.on = 0;
      fxN--;
    }
  }
}
function coins(n) {
  if (still.matches) return;
  coinK = 0;
  const q = $('cash').getBoundingClientRect(),
    tx = q.left + 22,
    ty = q.top + q.height / 2;
  for (let i = 0; i < n; i++) {
    const p = takeFx();
    if (!p) break;
    const a = -Math.PI * (0.1 + Math.random() * 0.8),
      d = 60 + Math.random() * 120;
    p.on = 1;
    p.conf = 0;
    p.a = -i * 0.012;
    p.x = carX + 110 * u;
    p.y = B - 70 * u;
    p.dx = Math.cos(a) * d * 1.3;
    p.dy = Math.sin(a) * d;
    p.d = i * 0.03;
    p.tx = tx;
    p.ty = ty;
    p.r = 7 + Math.random() * 4;
  }
}
function confetti(n, x, y, pw) {
  if (still.matches) return;
  for (let i = 0; i < n; i++) {
    const p = takeFx();
    if (!p) break;
    const a = -Math.PI * (0.12 + Math.random() * 0.76),
      v = pw * (0.5 + Math.random());
    p.on = 1;
    p.conf = 1;
    p.a = 0;
    p.l = 2 + Math.random() * 1.5;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(a) * v;
    p.vy = Math.sin(a) * v;
    p.r = 4 + Math.random() * 5;
    p.w = 3 + Math.random() * 7;
    p.c = CONF[i % 5];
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
  track('Route started');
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
  clearFx();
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
    track('Route finished');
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
  draw(); // saves the finished run, which crewSend reads
  crewSend();
  $('end').scrollTop = 0;
  if (win) reveal(2900);
  clearFx();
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
  track('Score posted');
  $('b-lx').focus();
  showBoard();
};
if (!online) $('b-top').hidden = $('b-top2').hidden = true;
/* ---------- links people send ---------- */
const link = readLink(location.search);
// Take it out of the address bar, so a refresh or a copied address starts clean.
if (link.beat || link.crew) history.replaceState(history.state, '', location.pathname);
/* The score to beat lasts for the day the link was opened. */
if (link.beat) save('dare', { ...link.beat, day: today() });
const dare = () => {
  const d = load('dare', null);
  return d?.day === today() ? d : null;
};
function dareLine() {
  const d = dare(),
    run = todaysRun();
  $('dare').hidden = !d || run?.view === 'end';
  if (!d) return;
  const same = d.game === gameNo(today()),
    city = cityFor(d.total);
  $('dare').replaceChildren(
    el('b', city ? `Yuh friend reach ${solid(city)}!` : 'Yuh friend set a score!'),
    same ? `${money(d.total)} on today's route. Can yuh beat dem?` : `${money(d.total)} on game #${d.game}. Beat dat today!`,
  );
}
function beatLine() {
  const d = dare(),
    gap = d ? S.total - d.total : 0;
  // The person who made the link sees no message if they open it themselves.
  const own = d && !gap && d.game === gameNo(S.day);
  $('beat').hidden = !d || own || S.day !== d.day;
  if (!d) return;
  $('beat').textContent =
    gap > 0
      ? `Yuh beat yuh friend by ${money(gap)}! Send it back to dem.`
      : gap < 0
        ? `Yuh friend beat yuh by ${money(-gap)}. Try again tomorrow.`
        : 'Yuh and yuh friend tie!';
}
/* ---------- crews ---------- */
const crewsOn = online && CONFIG.CREWS,
  MAX_CREWS = 5;
const myCrews = () => load('crews', []);
let crewAt = '',
  crewAsk = 0,
  joining = '';
/* Sends today's score to every crew once. A crew joined after playing still gets it. */
async function crewSend() {
  const run = todaysRun(),
    codes = myCrews().map((x) => x.c);
  if (!crewsOn || run?.view !== 'end' || !codes.length) return;
  const key = [run.day, ...codes].join();
  if (load('crewsent', '') === key) return;
  const r = await send({ type: 'crewrun', codes, day: isoDay(run.day), total: boardScore(run), id: boardId() });
  if (r?.ok) save('crewsent', key);
}
function crewForm(code, name) {
  crewAsk++;
  joining = code || '';
  $('ch').textContent = code ? `Join ${name}?` : 'Start a crew';
  $('cw').textContent = code
    ? 'Same 8 questions for everybody. See who fly farthest.'
    : 'A private board for yuh family, friends or work chat.';
  $('cnl').hidden = !!code;
  $('cn').required = !code;
  $('cn').value = '';
  $('cy').value ||= load('name', '');
  $('cb').textContent = code ? 'Join di crew' : 'Start mi crew';
  $('cf').hidden = false;
  $('cs').hidden = $('cp').hidden = true;
  if (!$('crew').open) $('crew').showModal();
}
async function showCrew(code) {
  const list = myCrews(),
    mine = list.find((x) => x.c === code) ?? list[0];
  if (!mine) return crewForm();
  const turn = ++crewAsk;
  crewAt = mine.c;
  $('ch').textContent = mine.n;
  $('cf').hidden = true;
  $('cs').hidden = false;
  $('ct').replaceChildren();
  $('cq').replaceChildren();
  $('cw').textContent = 'Loading…';
  $('b-cnew').disabled = list.length >= MAX_CREWS;
  $('b-cout').textContent = 'Leave crew';
  $('cp').hidden = list.length < 2;
  $('cp').replaceChildren(
    ...list.map((x) => {
      const b = el('button', x.n, x.c === mine.c ? 'on' : '');
      b.type = 'button';
      b.onclick = () => showCrew(x.c);
      return b;
    }),
  );
  if (!$('crew').open) $('crew').showModal();
  await crewSend();
  const b = await fetchCrew(mine.c, isoDay(today()));
  if (turn !== crewAsk) return;
  if (!b?.members) {
    $('cw').textContent = b ? 'This crew is closed.' : "Can't reach yuh crew. Check yuh connection and try again.";
    return;
  }
  const rank = (k) => {
    const all = b.members.filter((m) => m[k] != null).sort((x, y) => y[k] - x[k]);
    return all.map((m) => line(all.filter((x) => x[k] > m[k]).length + 1, m.n, m[k], m.n === mine.me));
  };
  const out = b.members.filter((m) => m.t == null).map((m) => m.n);
  $('ct').replaceChildren(...rank('t'));
  $('cq').replaceChildren(...rank('w'));
  $('cw').textContent =
    b.members.length < 2
      ? 'Only you in here so far. Send di link to yuh group chat.'
      : out.length
        ? `Still to drive today: ${out.slice(0, 6).join(', ')}${out.length > 6 ? ` and ${out.length - 6} more` : ''}.`
        : 'Everybody drive today!';
}
async function crewInvite(code) {
  if (myCrews().some((x) => x.c === code)) return showCrew(code);
  if (myCrews().length >= MAX_CREWS) return showCrew();
  const b = await fetchCrew(code, isoDay(today()));
  if (b?.members && S.view !== 'play' && !document.querySelector('dialog[open]')) crewForm(code, b.name);
}
$('b-crew').hidden = $('b-crew2').hidden = !crewsOn;
$('b-crew').onclick = $('b-crew2').onclick = () => showCrew(crewAt);
$('b-cx').onclick = () => $('crew').close();
$('b-cnew').onclick = () => crewForm();
$('cf').onsubmit = async (e) => {
  e.preventDefault();
  const tidy = (i) => $(i).value.replace(/’/g, "'").replace(/\s+/g, ' ').trim(),
    me = tidy('cy');
  $('cb').disabled = true;
  $('cw').textContent = 'Sending…';
  const r = await send({ type: 'crew', code: joining, crew: joining ? '' : tidy('cn'), name: me, id: boardId() });
  $('cb').disabled = false;
  if (!r?.ok) {
    $('cw').textContent =
      {
        crew: "Can't use that crew name. Try another, with 2 to 16 letters or numbers.",
        name: "Can't use that nickname. Try another, with 2 to 16 letters or numbers.",
        taken: 'Somebody in di crew have that nickname. Try another.',
        full: 'That crew is full.',
      }[r?.why] ?? "That didn't go through. Try again.";
    return;
  }
  save('name', me);
  save('crews', [...myCrews().filter((x) => x.c !== r.code), { c: r.code, n: r.crew, me: r.name }]);
  track(joining ? 'Crew joined' : 'Crew started');
  showCrew(r.code);
};
$('b-ci').onclick = async () => {
  const mine = myCrews().find((x) => x.c === crewAt),
    text = inviteText(mine.n, mine.c, SITE);
  try {
    if (touch.matches && navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      $('cw').textContent = 'Invite copied. Paste it in di group chat.';
    }
  } catch (e) {
    if (e.name !== 'AbortError') $('cw').textContent = text;
  }
};
/* Leaving needs a second tap. */
$('b-cout').onclick = async () => {
  if ($('b-cout').textContent === 'Leave crew') return void ($('b-cout').textContent = 'Tap again to leave');
  const code = crewAt;
  $('b-cout').disabled = true;
  const r = await send({ type: 'crewleave', code, id: boardId() });
  $('b-cout').disabled = false;
  if (!r?.ok) return void ($('cw').textContent = "That didn't go through. Try again.");
  save(
    'crews',
    myCrews().filter((x) => x.c !== code),
  );
  crewAt = '';
  if (myCrews().length) showCrew();
  else $('crew').close();
};
/* ---------- passport ---------- */
const record = () => {
  const book = load('pass', {});
  if (book[S.day] == null) save('pass', { ...book, [S.day]: prize()?.[1] ?? '' });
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
  const book = load('pass', {}),
    city = book[today()],
    { count, streak: days, places: got } = tally(book, today());
  inking = !!fresh && !!city;
  $('kh').textContent = inking ? `Yuh reach ${solid(city)}!` : 'Mi passport';
  $('kp').textContent = inking
    ? 'Tap di page and stamp it.'
    : got
      ? `${got} of 5 places${days > 1 ? `, ${days} days in a row` : ''}. Saved on this device.`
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
  dareLine();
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
  beatLine();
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
    text(dareText(S.total) + (cityFor(S.total) ? '!' : ''), 1262, 62, '#0d1b2a');
    text(SITE, 1318, 38, '#0d1b2a', 'Outfit');
  } finally {
    useContext(main);
  }
  return cvs;
}
function share() {
  const sq = ['⬜', ...FRUIT.slice(1).map((x) => x.emoji)];
  return shareText({
    day: S.day,
    total: S.total,
    site: SITE,
    fruits: Array.from({ length: 8 }, (_, i) => sq[Math.max(0, ...(S.log[i] || []).map((k) => k[1]))]).join(''),
  });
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
  clearFx();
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
    clearFx();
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
  if (S.view === 'home' && !d?.S && !still.matches && !link.crew) {
    cold = vt;
    T = 1;
  } else root.classList.remove('cold');
  snap = 1;
  draw(true);
  requestAnimationFrame(frame);
  if (link.crew && crewsOn) crewInvite(link.crew);
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S, f: [$('sq1').value, $('sa1').value] }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
