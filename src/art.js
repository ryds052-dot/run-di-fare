// Everything drawn: sky colours, landmarks, people and the taxi. Shapes stand on y = 0.
import { FRUIT } from './fruit.js';
export let c;
export const useContext = (x) => {
  c = x;
};
export const pose = { pit: 0, sy: 0 };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mixc = (a, b, t) => {
  a = hex(a);
  b = hex(b);
  return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)) + ')';
};
/* time, sky top, sky low, far ridge, mid ridge, near hill, sea, verge, road, tint alpha */
const SKY = [
  [0, '#4fc0ea', '#fff0c2', '#9cc7d6', '#5fa39c', '#3c9566', '#23b5bf', '#58b04c', '#5b6470', 0],
  [0.3, '#1296da', '#b9ecff', '#8bbbdc', '#4d95a0', '#2f8f57', '#0aa7b8', '#4fae45', '#565f6b', 0],
  [0.55, '#f2793f', '#ffdf8f', '#d58a72', '#a0626a', '#4d7f53', '#e79a62', '#6ba043', '#5d5560', 0.06],
  [0.78, '#3b2f7d', '#ff8068', '#7d4a80', '#553a72', '#2f5a5c', '#a65880', '#3f7d4c', '#443f55', 0.26],
  [1, '#0a1138', '#33509b', '#25366f', '#1a2958', '#143a47', '#1c3f7c', '#1f5a45', '#2b2f44', 0.42],
];
export const sky = (t) => {
  let i = 0;
  while (i < 3 && t > SKY[i + 1][0]) i++;
  const a = SKY[i],
    b = SKY[i + 1],
    k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
  return a.map((v, j) => (j && j < 9 ? mixc(v, b[j], k) : v + (b[j] - v) * k));
};
export const box = (x, y, w, h, f) => {
  c.fillStyle = f;
  c.fillRect(x, y, w, h);
};
export const cir = (x, y, r, f) => {
    c.fillStyle = f;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  },
  el2 = (x, y, a, b, f) => {
    c.fillStyle = f;
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, 7);
    c.fill();
  };
const pc = {};
export const pa = (d, f) => {
    c.fillStyle = f;
    c.fill((pc[d] ??= new Path2D(d)));
  },
  ln = (d, s, w) => {
    c.strokeStyle = s;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke((pc[d] ??= new Path2D(d)));
  };
export const rr = (x, y, w, h, r, f) => {
  c.fillStyle = f;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
export const at = (x, y, s, fn) => {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  fn();
  c.restore();
};
export const h1 = (n) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
export function palm(sw) {
  pa('M-4 0Q-12-60 6-118L13-116Q2-60 7 0z', '#7a4f2c');
  pa('M2 0Q-3-60 9-117L13-116Q2-60 7 0z', '#a37242');
  c.save();
  c.translate(9, -117);
  c.rotate(sw);
  pa('M0 0Q-42-34-76 12-38-12 0 4zM0 0Q40-36 78 8 38-12 0 4z', '#0f6e3c');
  pa('M0 0Q-50 4-56 52-28 18 2 4zM0 0Q48 2 56 50 28 18-2 4z', '#168a49');
  pa('M0 0Q-18-46-52-46-22-26-3 4zM0 0Q16-50 50-50 22-28 3 4z', '#2aa95a');
  cir(-4, 6, 6, '#7b4a22');
  cir(6, 7, 6, '#96602f');
  c.restore();
}
export function hut(col, roof, n) {
  box(-46, -52, 92, 52, col);
  box(-46, -52, 16, 52, '#0002');
  pa('M-58-50L-30-82H40L58-50z', roof);
  ln('M-38-52L-18-80M-14-52L-2-80M12-52L14-80M36-52L30-80', '#0003', 2);
  box(-8, -34, 20, 34, '#24506b');
  box(-36, -38, 18, 16, n ? '#ffe08a' : '#eaf6fb');
  box(22, -38, 18, 16, n ? '#ffe08a' : '#eaf6fb');
  ln('M-36-30h18M22-30h18', '#0004', 2);
}
export const M = {
  light(n, t) {
    pa('M-15 0L-9-150H9L15 0z', '#fff');
    pa('M-14-10L-12-50H12L14-10zM-10.500-88L-9.500-120H9.500L10.500-88z', '#dd2035');
    pa('M4 0L3-150H9L15 0z', '#0002');
    box(-14, -156, 28, 7, '#22303f');
    box(-8, -174, 16, 18, n ? '#fff3b0' : '#bfe3ee');
    pa('M-12-174L0-190 12-174z', '#dd2035');
    if (n) {
      c.globalAlpha = 0.3;
      pa('M0-165L-260-215V-125zM0-165L260-215V-125z', '#fff3b0');
      c.globalAlpha = 1;
    }
    box(18, -34, 50, 34, '#fff7e6');
    pa('M12-34L43-56 74-34z', '#b43b2b');
  },
  market(n) {
    for (const [x, a, g] of [
      [-95, '#dd2035', '#ffb43b'],
      [-22, '#0fa3b1', '#7bc043'],
      [51, '#ffcf1a', '#ff7a3d'],
    ]) {
      box(x, -56, 5, 56, '#7a5230');
      box(x + 57, -56, 5, 56, '#7a5230');
      box(x + 2, -26, 58, 26, '#a8713f');
      for (let i = 0; i < 6; i++) cir(x + 9 + i * 9, -29, 5.5, i % 2 ? g : '#e8452e');
      pa(`M${x - 6}-54L${x + 4}-78H${x + 58}L${x + 68}-54z`, a);
      pa(`M${x + 12}-54L${x + 18}-78H${x + 31}V-54zM${x + 44}-54V-78H${x + 53}L${x + 58}-54z`, '#fff');
    }
  },
  church(n) {
    box(-60, -60, 100, 60, '#e9dcc0');
    pa('M-68-58L-10-98 48-58z', '#9b3a30');
    box(34, -104, 34, 104, '#f4ead2');
    box(56, -104, 12, 104, '#0001');
    pa('M30-104L51-150 72-104z', '#9b3a30');
    ln('M51-150v-20M44-162h14', '#22303f', 3);
    for (const x of [-46, -20, 6]) rr(x, -42, 14, 28, [7, 7, 0, 0], n ? '#ffe08a' : '#3f7fa3');
    rr(43, -30, 16, 30, [8, 8, 0, 0], '#6a3d22');
    cir(51, -84, 7, '#fff');
  },
  falls(n, t) {
    pa('M-130 0Q-120-90-70-120T30-130Q100-120 130 0z', '#2f7d46');
    pa('M-46 0V-24L-34-26V-52L-22-54V-84L-8-88V-116H34V-88L46-84V-54L58-52V-24L70-22V0z', '#d8f6fb');
    ln('M-20-50v20M4-108v22M20-110v20M34-80v24M0-48v22M46-46v20M-30-20v16M20-20v16M56-18v14', '#8fd8e8', 4);
    for (let i = 0; i < 5; i++) cir(-40 + i * 26, -3 + Math.sin(t * 3 + i) * 2, 11, '#fff');
    for (const x of [-98, -76, 90, 108]) cir(x, -30 - h1(x) * 50, 20, '#3f9b55');
  },
  statue() {
    box(-34, -26, 68, 26, '#b9b2a4');
    box(-24, -52, 48, 28, '#d3ccbd');
    box(12, -52, 12, 28, '#0002');
    pa('M-14-52L-12-98Q0-108 12-98L14-52H3V-74H-3V-52z', '#5f5a4a');
    cir(0, -112, 9, '#5f5a4a');
    ln('M11-94L24-112', '#5f5a4a', 7);
    for (const [x, f] of [
      [-66, '#111'],
      [-54, '#ffcf1a'],
      [58, '#0a8f47'],
      [70, '#ffcf1a'],
    ]) {
      box(x, -96, 2.5, 96, '#89939c');
      pa(`M${x + 2}-96h26l-6 9 6 9h-26z`, f);
    }
  },
  bar(n) {
    box(-60, -10, 120, 10, '#a8713f');
    for (const x of [-54, 48]) box(x, -70, 6, 62, '#7a5230');
    box(-44, -36, 88, 28, '#0fa3b1');
    box(-50, -40, 100, 6, '#7a5230');
    pa('M-84-62Q0-128 84-62L70-56 56-63 42-56 28-63 14-56 0-63-14-56-28-63-42-56-56-63-70-56z', '#c9974a');
    pa('M0-95Q50-92 84-62L70-56 56-63 42-56 28-63 14-56z', '#0002');
    for (let i = 0; i < 5; i++) cir(-34 + i * 17, -52, 4, ['#ff5a4d', '#ffcf1a', '#39c36a'][i % 3]);
    at(98, 0, 0.8, () => {
      ln('M0 0V-70', '#eee', 4);
      pa('M-44-62Q0-108 44-62z', '#dd2035');
      pa('M-15-62Q0-108 15-62z', '#fff');
    });
  },
  tower(n) {
    box(-30, -14, 60, 14, '#b9b2a4');
    box(-20, -128, 40, 114, '#f3ead6');
    box(8, -128, 12, 114, '#0002');
    box(-25, -134, 50, 7, '#b43b2b');
    box(-25, -96, 50, 5, '#b43b2b');
    cir(0, -114, 12, '#22303f');
    cir(0, -114, 9.5, n ? '#ffe9a3' : '#fff');
    ln('M0-114v-6M0-114l5 3', '#22303f', 2);
    pa('M-24-134L0-172 24-134z', '#0a6b3d');
    rr(-8, -44, 16, 30, [8, 8, 0, 0], '#6a3d22');
    for (const y of [-84, -66]) rr(-5, y, 10, 14, [5, 5, 0, 0], '#3f7fa3');
  },
  house(n) {
    box(-84, -8, 168, 8, '#b9b2a4');
    box(-70, -64, 140, 56, '#ffd98a');
    box(-70, -64, 140, 10, '#0002');
    pa('M-90-60L-54-100H54L90-60z', '#c23a35');
    ln('M-62-62L-36-98M-34-62L-18-98M-6-62V-98M22-62L16-98M50-62L36-98', '#0002', 2);
    for (const x of [-78, -40, 34, 74]) box(x, -60, 5, 52, '#fff');
    ln('M-76-26H-36M38-26H76M-68-26v18M-58-26v18M-48-26v18M46-26v18M56-26v18M66-26v18', '#fff', 3);
    box(-12, -46, 24, 38, '#0f6f86');
    for (const x of [-62, 24]) box(x, -48, 20, 18, n ? '#ffe08a' : '#bfe3ee');
  },
  bamboo(n, t) {
    for (let i = 0; i < 13; i++) {
      c.save();
      c.translate(-150 + i * 25, 0);
      c.rotate((i % 2 ? 0.08 : -0.08) + Math.sin(t + i) * 0.012);
      ln('M0 0V-150', i % 3 ? '#7fa83a' : '#a9bf4a', 5);
      ln('M0-40h.1M0-80h.1M0-120h.1', '#4f7a2a', 7);
      pa(
        'M0-150Q-40-150-50-116-24-134 0-138zM0-150Q42-152 54-120 26-134 0-138zM0-118Q-26-118-34-94-16-106 0-108z',
        '#4f9a3a',
      );
      c.restore();
    }
  },
  court(n) {
    box(-90, -10, 180, 10, '#b9b2a4');
    box(-80, -72, 160, 62, '#c9673f');
    box(-88, -80, 176, 10, '#fff');
    pa('M-40-78L0-108 40-78z', '#fff');
    pa('M-26-81L0-101 26-81z', '#c9673f');
    for (let i = 0; i < 7; i++) box(-80 + i * 25.5, -70, 7, 60, '#fff');
    for (let i = 0; i < 6; i++) rr(-70 + i * 25.5, -54, 13, 30, [6, 6, 0, 0], n ? '#ffe08a' : '#28475c');
    box(-14, -132, 28, 26, '#fff');
    pa('M-18-132Q0-156 18-132z', '#0a6b3d');
  },
  air(n) {
    box(-190, -54, 250, 54, '#eef3f6');
    box(-190, -54, 250, 9, '#0fa3b1');
    for (let i = 0; i < 11; i++) box(-182 + i * 22, -38, 17, 24, n ? '#ffe9a3' : '#6fb9d6');
    box(84, -120, 16, 120, '#dfe6ea');
    pa('M70-120H114L122-146H62z', '#28475c');
    box(60, -152, 64, 7, '#dd2035');
    rr(-136, -84, 140, 30, 5, '#0d1b2a');
    c.fillStyle = '#ffcf1a';
    c.font = '400 17px "Bowlby One",Arial';
    c.textAlign = 'center';
    c.fillText('Departures', -66, -62);
  },
};
export const jet = () => {
  pa('M-84-4Q-88-15-70-17L56-19Q86-17 94-4 86 7 56 8H-60Q-80 8-84-4z', '#fff');
  pa('M-84-4Q-80 8-60 8H56Q86 7 94-4z', '#d4dee6');
  pa('M-82-14L-98-48H-76L-50-17z', '#dd2035');
  pa('M14 0L-26 34H-8L42 2z', '#a9b8c4');
  for (let i = 0; i < 9; i++) cir(-46 + i * 12, -8, 2.6, '#28475c');
  pa('M72-13h10q5 3 8 6H72z', '#28475c');
};
export const FOLK = [
  ['#5b3420', '#dd2035', '#22344a', 'cap'],
  ['#7d4c2c', '#ffb52e', '#7b2d6b', 'wrap'],
  ['#40241a', '#fff', '#1f5c99', 'bun'],
  ['#8f5d38', '#17a36b', '#39414f', 'afro'],
  ['#5b3420', '#ff7a4d', '#2c5e6e', 'straw'],
  ['#6d4027', '#4cc3f0', '#5a3a22', 'locks'],
  ['#40241a', '#ffcf1a', '#7a1e2e', 'wrap'],
  ['#7d4c2c', '#f28ab8', '#22344a', 'afro'],
];
function head(f) {
  const h = f[3];
  if (h === 'locks') pa('M-9-3Q-13 12-10 20H-4L-2 0H2L4 20H10Q13 12 9-3z', '#1c120d');
  if (h === 'afro') cir(0, -4, 12, '#1c120d');
  cir(0, 0, 8.5, f[0]);
  if (h === 'cap') pa('M-9-1Q-9-11 0-11T9-3L16-2V1L-9 1z', f[1]);
  if (h === 'wrap') pa('M-9 0Q-13-18 2-19T9-1Q0-7-9 0z', '#e0457b');
  if (h === 'bun') {
    pa('M-9 1Q-10-10 0-10T9 0Q0-6-9 1z', '#1c120d');
    cir(-3, -13, 5, '#1c120d');
  }
  if (h === 'straw') {
    el2(0, -4, 17, 3.5, '#e2bd6d');
    pa('M-9-4Q-8-15 0-15T9-4z', '#edcf8a');
  }
  if (h === 'locks') pa('M-9 1Q-10-10 0-10T9 1Q0-5-9 1z', '#1c120d');
  cir(3.5, 0, 1.2, '#111');
}
export function person(f, t, walk, wave) {
  const s = walk ? Math.sin(t * 14) * 9 : 0,
    b = Math.sin(t * 2.4 + f[1].length + hex(f[2])[0]) * 0.8;
  c.lineCap = 'round';
  ln('M0 0', f[2], 1);
  el2(0, 1, 13, 3, '#0003');
  c.strokeStyle = f[2];
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(-3, -30);
  c.lineTo(-4 - s, -3);
  c.moveTo(3, -30);
  c.lineTo(4 + s, -3);
  c.stroke();
  c.strokeStyle = '#1b2229';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-5 - s, -1);
  c.lineTo(0 - s, -1);
  c.moveTo(3 + s, -1);
  c.lineTo(8 + s, -1);
  c.stroke();
  c.save();
  c.translate(0, b);
  if (f[3] === 'wrap') pa('M-9-36H9L15-10H-15z', f[2]);
  rr(-10, -58, 20, 30, 7, f[1]);
  pa('M4-58q6 1 6 7v16q0 7-6 7z', '#0002');
  c.strokeStyle = f[0];
  c.lineWidth = 5.5;
  c.beginPath();
  c.moveTo(-9, -52);
  if (wave) {
    const a = Math.sin(t * 9) * 5;
    c.lineTo(-18, -60);
    c.lineTo(-21 + a, -76);
  } else c.lineTo(-13, -34);
  c.moveTo(9, -52);
  c.lineTo(13, -35);
  c.stroke();
  if (f[3] === 'straw' || f[3] === 'bun') rr(7, -36, 13, 14, 3, '#ffcf1a');
  c.translate(0, -68);
  head(f);
  c.restore();
}
const DOORS = [86, 64, 148, 126];
/* The roof rack: five fruits along the bottom, three on top. Each is [level, how far above its place]. */
function rack(load) {
  ln('M60 8V-13M186 10V-13', '#5c6b77', 4);
  load.forEach(([r, up], i) => {
    const x = i < 5 ? 75 + i * 24 : 99 + (i - 5) * 24,
      y = (i < 5 ? -26 : -46) - up;
    if (r) at(x - 14, y - 14, 0.6, () => FRUIT[r].art.forEach(([d, f]) => pa(d, f)));
  });
  rr(54, -21, 138, 5, 2, '#a8743c');
  rr(54, -14, 138, 6, 2, '#c08a4a');
  for (const x of [56, 121, 184]) rr(x, -25, 6, 17, 2, '#8a5a2b');
}
export function taxi(t, spin, bounce, n, k, off, load) {
  el2(150, 122, 146, 8, '#0004');
  if (n > 0.62) {
    const g = c.createLinearGradient(288, 0, 520, 0);
    g.addColorStop(0, '#fff3b090');
    g.addColorStop(1, '#fff3b000');
    pa('M288 72L520 44V128H390z', g);
  }
  c.save();
  c.translate(150, 102 + bounce + pose.sy);
  c.rotate(pose.pit);
  c.scale(1 + pose.sy * 0.004, 1 - pose.sy * 0.008);
  c.translate(-150, -102);
  pa('M12 100V60q0-9 9-13L46 14q6-9 18-9h112q13 0 21 9l31 33 46 8q18 4 18 20v25z', '#fff');
  pa('M12 82h280v18H12z', '#cfd9e0');
  pa('M21 47L46 14q6-9 18-9h112q13 0 21 9l3 3H62q-10 0-15 8L32 47z', '#e9eff3');
  pa('M34 48L56 20q4-5 11-5h40v33zM113 15h61q9 0 14 6l25 27H113z', '#1c3b51');
  c.save();
  c.beginPath();
  c.rect(30, 12, 186, 37);
  c.clip();
  at(186, 35, 1, () => {
    rr(-11, 9, 22, 20, 7, '#ffcf1a');
    head(FOLK[0]);
  });
  for (let i = 0; i < k; i++) {
    const f = FOLK[(off + i) % 8];
    at(DOORS[i], 36, 1, () => {
      rr(-10, 9, 20, 20, 7, f[1]);
      head(f);
    });
  }
  c.restore();
  pa('M52 48L74 15H84L62 48zM150 48L168 15H174L157 48z', '#ffffff2b');
  ln('M110 14V98M202 50V98M30 50V60', '#aebbc4', 2);
  box(12, 64, 280, 12, '#ffcf1a');
  for (let i = 0; i < 24; i++)
    (box(12 + i * 12, 64 + (i % 2) * 6, i < 23 ? 6 : 4, 6, '#0d1b2a'),
      box(18 + i * 12, 70 - (i % 2) * 6, i < 23 ? 6 : 0, 6, '#0d1b2a'));
  rr(120, 56, 16, 4, 2, '#8696a1');
  rr(180, 56, 16, 4, 2, '#8696a1');
  rr(212, 42, 11, 9, 3, '#22303f');
  pa('M280 58q12 2 12 15h-12z', n > 0.62 ? '#fff6c2' : '#ffe9a0');
  box(12, 54, 8, 18, '#dd2035');
  rr(280, 86, 16, 10, 2, '#dd2035');
  rr(8, 92, 14, 9, 3, '#5c6b77');
  rack(load);
  rr(94, -9, 66, 16, 5, '#dd2035');
  c.fillStyle = '#fff';
  c.font = '400 11.500px "Bowlby One",Arial';
  c.textAlign = 'center';
  c.fillText('TAXI', 127, 3.5);
  c.restore();
  for (const x of [72, 236]) {
    pa(`M${x - 27} 100a27 27 0 0 1 54 0z`, '#22303f');
    at(x, 101, 1, () => {
      cir(0, 0, 21, '#161c22');
      cir(0, 0, 12.5, '#d4dde3');
      c.rotate(spin);
      ln('M0-10V10M-10 0H10M-7-7L7 7M7-7L-7 7', '#75838e', 2.5);
      cir(0, 0, 4, '#ffcf1a');
    });
  }
}
/* The sponsor's coach, in our own style and colours. It isn't a copy of their real buses or logo.
   Fruits ride in the luggage bay instead of on the roof. */
export function coach(t, spin, bounce, n, k, off, load, name) {
  el2(200, 122, 200, 8, '#0004');
  if (n > 0.62) {
    const g = c.createLinearGradient(392, 0, 610, 0);
    g.addColorStop(0, '#fff3b090');
    g.addColorStop(1, '#fff3b000');
    pa('M392 80L610 52V128H480z', g);
  }
  c.save();
  c.translate(200, 102 + bounce + pose.sy);
  c.rotate(pose.pit * 0.7);
  c.scale(1 + pose.sy * 0.003, 1 - pose.sy * 0.006);
  c.translate(-200, -102);
  rr(70, -38, 70, 10, 4, '#cfd9e0');
  rr(230, -38, 70, 10, 4, '#cfd9e0');
  pa('M6 100V-18q0-12 12-12H358q14 0 20 12l14 46q4 12 4 24V92q0 8-8 8z', '#fff');
  pa('M6 82H396V92q0 8-8 8H6z', '#cfd9e0');
  pa('M6 31H392l4 20v6H6z', '#ffcf1a');
  pa('M6 57H396v4H6z', '#dd2035');
  c.save();
  c.beginPath();
  c.rect(18, -20, 310, 46);
  c.clip();
  box(18, -20, 310, 46, '#28536e');
  // Riders fill the seats from the front, so the coach looks busier as the route goes on.
  for (let i = 0; i < Math.min(6, k); i++) {
    const f = FOLK[(off + i) % 8];
    at(302 - i * 52, 14, 1, () => {
      rr(-10, 9, 20, 20, 7, f[1]);
      head(f);
    });
  }
  c.restore();
  pa('M334-20H356q8 0 11 8l12 38H334z', '#28536e');
  c.save();
  c.beginPath();
  c.rect(334, -20, 40, 46);
  c.clip();
  at(350, 14, 1, () => {
    rr(-11, 9, 22, 20, 7, '#ffcf1a');
    head(FOLK[0]);
  });
  c.restore();
  for (let x = 69; x < 320; x += 52) box(x, -20, 5, 46, '#fff');
  pa('M30 26L48-20H56L38 26zM238 26L256-20H262L244 26z', '#ffffff2b');
  c.fillStyle = '#0d1b2a';
  c.font = '800 24px Outfit,Arial';
  c.textAlign = 'center';
  c.fillText(name, 200, 52.5, 340);
  rr(96, 64, 212, 30, 5, '#0d1b2a');
  c.save();
  c.beginPath();
  c.rect(98, 66, 208, 26);
  c.clip();
  for (let i = 0; i < 8; i++) {
    const [r, up] = load[i] || [0, 0],
      x = 98.5 + i * 26;
    rr(x, 66.5, 25, 25, 4, r ? '#fff6d6' : '#33475a');
    if (r) at(x + 0.5, 67 - up * 0.25, 0.4, () => FRUIT[r].art.forEach(([d, f]) => pa(d, f)));
  }
  c.restore();
  pa('M384 70q11 2 12 14h-12z', n > 0.62 ? '#fff6c2' : '#ffe9a0');
  box(6, 62, 7, 18, '#dd2035');
  pa('M380-14h12q5 0 5 5v12h-6V-7h-11z', '#22303f');
  c.restore();
  for (const x of [66, 338]) {
    pa(`M${x - 27} 100a27 27 0 0 1 54 0z`, '#22303f');
    at(x, 101, 1, () => {
      cir(0, 0, 21, '#161c22');
      cir(0, 0, 12.5, '#d4dde3');
      c.rotate(spin);
      ln('M0-10V10M-10 0H10M-7-7L7 7M7-7L-7 7', '#75838e', 2.5);
      cir(0, 0, 4, '#ffcf1a');
    });
  }
}
