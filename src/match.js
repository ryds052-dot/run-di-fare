// Answer matching: spelling, punctuation and small typos are forgiven.
export function norm(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\bsaint\b/g, 'st')
    .replace(/^(the|a|an) /, '')
    .trim();
}
export function dist(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
    p = c;
  }
  return p[b.length];
}
export function find(q, raw) {
  const v = norm(raw),
    forms = [
      v,
      v.replace(
        / (river|beach|mango|mangoes|dance|parish|bird|fm|tea|high|high school|town|cave|caves|falls|festival|juice|hurricane)$/,
        '',
      ),
    ];
  for (const f of forms) {
    const h = q.a.find((x) => x.k.includes(f));
    if (h) return h;
  }
  let best = null,
    bd = 9,
    tie = false;
  for (const x of q.a)
    for (const k of x.k) {
      const lim = k.length >= 9 ? 2 : k.length >= 5 ? 1 : 0,
        d = Math.min(...forms.map((f) => dist(f, k)));
      if (d <= lim) {
        if (d < bd) {
          bd = d;
          best = x;
          tie = false;
        } else if (d === bd && x !== best) tie = true;
      }
    }
  return tie ? null : best;
}
