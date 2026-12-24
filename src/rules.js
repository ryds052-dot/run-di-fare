// Fares, routes, prizes and which questions come up when.
export const PAY = [0, 500, 1000, 2000, 3500];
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
export const TIERS = [
  [22000, 'London'],
  [17000, 'Toronto'],
  [12000, 'New York'],
  [8000, 'Miami'],
  [4000, 'Grand Cayman'],
];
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
export const shuffle = (n, r) => {
  const o = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
};
