// The passport: a stamp for the place each day's fares reached. It lives only on the player's device.
const ring = (n, r, turn = 0) =>
  'M' +
  Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * Math.PI * 2 - Math.PI / 2;
    return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join('L') +
  'z';
const circle = 'M50 4A46 46 0 1 1 49.9 4z';
export const STAMPS = {
  'Grand Cayman': {
    col: '#0b7d86',
    shape: circle,
    icon: 'M52 15Q70 28 72 47H52zM48 21V47H31Q41 37 48 21zM27 50H75L68 59H35zM22 61q7-4 14 0t14 0 14 0 14 0v3q-7 4-14 0t-14 0-14 0-14 0z',
  },
  Miami: {
    col: '#c2257a',
    shape: ring(8, 47, 0.5),
    icon: 'M48 32q5 12 2 26h6q2-15-4-26zM50 32Q38 20 27 30q10-2 14 1-10 1-13 12 9-9 22-10zM50 32q12-12 23-2-10-2-14 1 10 1 13 12-9-9-22-10zM50 32q-3-12 6-18 3 10-6 18zM30 56h40v3H30z',
  },
  'New York': {
    col: '#1f4fa3',
    shape: 'M12 6H88Q94 6 94 12V88Q94 94 88 94H12Q6 94 6 88V12Q6 6 12 6z',
    icon: 'M22 58V36h11v22zM35 58V26h5v-5h4v-9h3v9h4v5h5v32zM58 58V31l11-6v33zM71 58V41h8v17z',
  },
  Toronto: {
    col: '#b3261e',
    shape: ring(6, 48),
    icon: 'M49 10h2l1 16h2q6 1 6 5t-6 5h-1l3 23H44l3-23h-1q-6-1-6-5t6-5h2zM24 59V45h9v14zM67 59V40h9v19z',
  },
  London: {
    col: '#5b2a91',
    shape: 'M50 3Q72 3 88 12 97 32 97 50T88 88Q72 97 50 97T12 88Q3 68 3 50T12 12Q28 3 50 3z',
    icon: 'M50 8l8 13v5H42v-5zM42 28h16v32H42zM50 32a6 6 0 1 0 .1 0zM22 60q2-14 18-15v4q-9 2-10 11zM78 60q-2-14-18-15v4q9 2 10 11z',
  },
};
const long = (c) => (c.length > 9 ? 7.8 : 13);
export const stampSvg = (city, day = '') => {
  const s = STAMPS[city];
  return `<svg class="stp" viewBox="0 0 100 100" aria-hidden="true" fill="${s.col}" font-family="Outfit,sans-serif" font-weight="800" text-anchor="middle"><path d="${s.shape}" fill="${s.col}14" stroke="${s.col}" stroke-width="3.500"/><path d="${s.shape}" transform="translate(5 5) scale(.9)" fill="none" stroke="${s.col}" stroke-width="1"/><path d="${s.icon}" fill-rule="evenodd"/><text x="50" y="74" font-size="${long(city)}">${city.toUpperCase()}</text><text x="50" y="85" font-size="8">${day}</text></svg>`;
};
/* The same stamp on a canvas, 100 units square from the current origin. */
export function drawStamp(x, city, day) {
  const s = STAMPS[city];
  x.fillStyle = '#fffaf0';
  x.fill(new Path2D(s.shape));
  x.strokeStyle = x.fillStyle = s.col;
  x.lineWidth = 3.5;
  x.stroke(new Path2D(s.shape));
  x.save();
  x.translate(5, 5);
  x.scale(0.9, 0.9);
  x.lineWidth = 1;
  x.stroke(new Path2D(s.shape));
  x.restore();
  x.fill(new Path2D(s.icon), 'evenodd');
  x.textAlign = 'center';
  x.font = `800 ${long(city)}px Outfit,sans-serif`;
  x.fillText(city.toUpperCase(), 50, 74);
  x.font = '800 8px Outfit,sans-serif';
  x.fillText(day, 50, 85);
}
/* `book` maps a day number to the city reached, or '' for a day that fell short. */
export function tally(book, today) {
  const count = {};
  for (const c of Object.values(book)) if (c) count[c] = (count[c] || 0) + 1;
  let streak = 0;
  for (let d = book[today] == null ? today - 1 : today; book[d] != null; d--) streak++;
  return { count, streak, places: Object.keys(count).length };
}
