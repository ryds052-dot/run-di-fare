// Fares, routes, prizes and which questions come up when.
export const PAY = [0, 500, 1000, 2000, 3500],
  WORD = ['', 'Everybody say that', 'Decent', 'Rare one', 'Genius'];
export const SECS = 30;
export const ROUTES = [
  {
    air: 'Sangster International',
    stops: [
      'Port Antonio, Portland',
      'Buff Bay, Portland',
      'Annotto Bay, St Mary',
      'Port Maria, St Mary',
      'Ocho Rios, St Ann',
      "St Ann's Bay, St Ann",
      'Discovery Bay, St Ann',
      'Falmouth, Trelawny',
    ],
  },
  {
    air: 'Norman Manley International',
    stops: [
      'Negril, Westmoreland',
      'Savanna-la-Mar, Westmoreland',
      'Black River, St Elizabeth',
      'Santa Cruz, St Elizabeth',
      'Mandeville, Manchester',
      'May Pen, Clarendon',
      'Old Harbour, St Catherine',
      'Spanish Town, St Catherine',
    ],
  },
];
export const TIERS = {
  out: [
    [22000, 'London'],
    [17000, 'Toronto'],
    [12000, 'New York'],
    [8000, 'Miami'],
    [4000, 'Grand Cayman'],
  ],
  in: [
    [22000, 'Two barrels and a TV'],
    [17000, 'Two full barrels'],
    [12000, 'One full barrel'],
    [8000, 'A heavy suitcase'],
    [4000, 'A tin of cookies'],
  ],
};
export const CODES = { London: 'LHR', Toronto: 'YYZ', 'New York': 'JFK', Miami: 'MIA', 'Grand Cayman': 'GCM' };
export const MARK = [
  ['light', 'market', 'church', 'church', 'falls', 'statue', 'bar', 'tower'],
  ['light', 'market', 'house', 'bamboo', 'court', 'market', 'tower', 'court'],
];
export function rng(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const STOPS = 8;
const shuffle = (n, r) => {
  const o = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
};
/** Days since 1970 on the player's own calendar. */
export const dayNumber = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
/** The whole bank is dealt out before any daily question repeats. */
export function pickDaily(day, total) {
  const per = Math.floor(total / STOPS),
    at = day % per;
  return {
    route: day % 2,
    qs: shuffle(total, rng(Math.floor(day / per) * 7919 + 13)).slice(at * STOPS, (at + 1) * STOPS),
  };
}
/** A free run avoids the questions in `recent`. */
export function pickFree(total, recent = [], rand = Math.random) {
  const o = shuffle(total, rand),
    fresh = o.filter((i) => !recent.includes(i));
  return { route: Math.floor(rand() * 2), qs: [...fresh, ...o.filter((i) => recent.includes(i))].slice(0, STOPS) };
}
