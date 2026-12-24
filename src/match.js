// Answer matching and autocorrect.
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
const EXTRA =
  / (river|beach|mango|mangoes|dance|parish|bird|fm|tea|high|high school|town|cave|caves|falls|festival|juice|hurricane|hotel|resort|college|soup|ice cream|tree|song|spoken|fish)$/;

/** Edits between two words: add, drop, change, or swap two neighbours. Gives up past `max`. */
export function dist(a, b, max = 4) {
  if (Math.abs(a.length - b.length) > max) return 99;
  let two = [],
    one = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1);
    }
    two = one;
    one = row;
  }
  return one[b.length];
}
/** Roughly how it sounds, so "Shelly Ann Frazer Price" finds Fraser-Pryce. */
const spoken = (s) =>
  s
    .replace(/ /g, '')
    .replace(/ph/g, 'f')
    .replace(/ck|ch|c(?=[aouklrt])|q/g, 'k')
    .replace(/c|z/g, 's')
    .replace(/w?h(?=[aeiou])/g, 'h')
    .replace(/(?<=[a-z])h/g, '')
    .replace(/[aeiouy]+/g, 'a')
    .replace(/(.)\1+/g, '$1')
    .replace(/a$/, '');
const sorted = (s) => s.split(' ').sort().join(' ');
const allowed = (k) => (k.length >= 13 ? 3 : k.length >= 8 ? 2 : k.length >= 5 ? 1 : 0);

/**
 * Looks for a typed answer. Returns
 *   { hit, fixed }  it's on the list; `fixed` means the spelling was corrected
 *   { near }        close to one answer, but not close enough to assume
 *   {}              nothing like it
 */
export function match(q, raw) {
  const v = norm(raw);
  if (!v) return {};
  const forms = [...new Set([v, v.replace(EXTRA, '')])];
  const only = (test) => {
    const found = q.a.filter((x) => x.k.some(test));
    return found.length === 1 ? found[0] : null;
  };
  for (const f of forms) {
    const hit = q.a.find((x) => x.k.includes(f));
    if (hit) return { hit, fixed: false };
  }
  for (const f of forms) {
    const hit =
      only((k) => k.replace(/ /g, '') === f.replace(/ /g, '')) ||
      (f.includes(' ') && only((k) => sorted(k) === sorted(f)));
    if (hit) return { hit, fixed: true };
  }
  let best = null,
    score = 99,
    tie = false,
    size = 0;
  for (const x of q.a)
    for (const k of x.k) {
      const d = Math.min(...forms.map((f) => dist(f, k)));
      if (d < score) [best, score, tie, size] = [x, d, false, k.length];
      else if (d === score && x !== best) tie = true;
    }
  if (best && !tie && score <= allowed('x'.repeat(size))) return { hit: best, fixed: true };
  for (const f of forms) {
    const s = spoken(f);
    const hit = s.length >= 4 && only((k) => k.length >= 5 && k[0] === f[0] && spoken(k) === s);
    if (hit) return { hit, fixed: true };
  }
  if (best && !tie && size >= 5 && v.length >= 4 && score <= Math.min(4, Math.ceil(size * 0.34))) return { near: best };
  return {};
}
export const find = (q, raw) => match(q, raw).hit ?? null;
