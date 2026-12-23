// Builds the 8 questions for any date. Everyone gets the same 8, with no server:
// the date is the only input. Each topic can come up plain or with a twist
// ("Must start with S"), and all of them are dealt out before any repeats.
import { norm, find } from './match.js';
import { Q } from './questions.js';
import { STOPS, rng, shuffle } from './rules.js';

const letters = (s) => s.replace(/ /g, '');
const an = (l) => ('AEFHILMNORSX'.includes(l) ? 'an ' : 'a ') + l;
const TWISTS = [{ rule: '', ok: () => true }];
for (const l of 'abcdefghijklmnopqrstuvwxyz') {
  const L = l.toUpperCase();
  TWISTS.push({ rule: `Must start with ${L}`, ok: (s) => s.startsWith(l) });
  TWISTS.push({ rule: `Must end with ${L}`, ok: (s) => s.endsWith(l) });
  if ('bcdfghjkmpvwyz'.includes(l)) TWISTS.push({ rule: `Must have ${an(L)} in it`, ok: (s) => s.includes(l) });
  const next = String.fromCharCode(l.charCodeAt(0) + 1);
  if (l < 'w')
    TWISTS.push({ rule: `Must start with ${L} or ${next.toUpperCase()}`, ok: (s) => s[0] === l || s[0] === next });
}
TWISTS.push({ rule: 'Must be one word', ok: (s) => !s.includes(' ') });
TWISTS.push({ rule: 'Must be two words or more', ok: (s) => s.includes(' ') });
TWISTS.push({ rule: 'Must have a double letter', ok: (s) => /([a-z])\1/.test(s) });
TWISTS.push({ rule: 'Must be 10 letters or longer', ok: (s) => letters(s).length >= 10 });
TWISTS.push({ rule: 'Must be 5 letters or shorter', ok: (s) => letters(s).length <= 5 });

const MIN = 5;
/** A topic plus a twist. Rarity is ranked again among the answers that still fit. */
export function makeQuestion(topic, twist) {
  const { t, a: pool } = Q[topic];
  const { rule, ok } = TWISTS[twist];
  if (!twist) return { id: `${topic}.0`, t, rule, pool, a: pool, ok };
  const fits = pool.filter((x) => ok(norm(x.n)));
  const a = [...fits].sort((x, y) => x.r - y.r).map((x, i) => ({ ...x, r: 1 + Math.floor((4 * i) / fits.length) }));
  return { id: `${topic}.${twist}`, t, rule, pool, a, ok };
}

/** Returns { hit: {n, r} } or { real: name } when it's right but breaks the twist, or {}. */
export function judge(q, raw) {
  const exact = find({ a: q.a }, raw);
  const any = find({ a: q.pool }, raw);
  if (exact && (!any || any.n === exact.n)) return { hit: exact };
  if (!any) return {};
  // "Cobra" counts for "Must start with C" even though we list him as Mad Cobra.
  return q.ok(norm(raw)) ? { hit: any } : { real: any.n };
}

const spelled = (topic) => Q[topic].a.every((x) => !/\d/.test(x.n));
const PLAIN = Q.map((_, topic) => ({ topic, twist: 0 }));
const TWISTED = Q.map((x, topic) =>
  TWISTS.flatMap(({ ok }, twist) => {
    const n = twist && spelled(topic) ? x.a.filter((a) => ok(norm(a.n))).length : 0;
    return n >= MIN && n <= x.a.length * 0.8 ? [{ topic, twist }] : [];
  }),
);
const STRAIGHT = 2,
  TWISTY = STOPS - STRAIGHT;
/** How many different questions there are, and how many days each kind lasts before repeating. */
export const TOTAL = PLAIN.length + TWISTED.flat().length;
export const PLAIN_DAYS = PLAIN.length / STRAIGHT;
export const TWIST_DAYS = Math.floor(TWISTED.flat().length / TWISTY);

const plainFor = (day) => {
  const at = day % PLAIN_DAYS;
  return shuffle(PLAIN.length, rng(Math.floor(day / PLAIN_DAYS) * 7919 + 13))
    .slice(at * STRAIGHT, (at + 1) * STRAIGHT)
    .map((i) => PLAIN[i]);
};

let made = -1,
  deal;
function twistsFor(day) {
  const cycle = Math.floor(day / TWIST_DAYS);
  if (made !== cycle) {
    const r = rng(cycle * 104729 + 2027);
    // Spread each topic evenly over the cycle so the same one doesn't bunch up.
    const cards = TWISTED.flatMap((list) => {
      const shift = r();
      return shuffle(list.length, r).map((k, j) => ({ ...list[k], at: (j + shift) / list.length }));
    }).sort((x, y) => x.at - y.at);
    const days = Array.from({ length: TWIST_DAYS }, (_, i) => ({
      cards: [],
      topics: new Set(plainFor(cycle * TWIST_DAYS + i).map((x) => x.topic)),
    }));
    const put = (d, card) => {
      if (d.cards.length === TWISTY || d.topics.has(card.topic)) return false;
      d.cards.push(card);
      d.topics.add(card.topic);
      return true;
    };
    const left = cards.filter((card) => !days.some((d) => put(d, card)));
    // The last days can come up short when only clashing topics remain: swap with an earlier day.
    for (const d of days)
      while (d.cards.length < TWISTY) {
        const spare = left.pop();
        const swap = days.find(
          (o) =>
            o !== d &&
            o.cards.length === TWISTY &&
            !o.topics.has(spare.topic) &&
            o.cards.some((x) => !d.topics.has(x.topic)),
        );
        const i = swap.cards.findIndex((x) => !d.topics.has(x.topic));
        const [moved] = swap.cards.splice(i, 1, spare);
        swap.topics.delete(moved.topic);
        swap.topics.add(spare.topic);
        put(d, moved);
      }
    made = cycle;
    deal = days;
  }
  return deal[day % TWIST_DAYS].cards;
}

/** Jamaica's calendar, for everyone, wherever they are. Jamaica has no clock changes. */
export const dayNumber = (ms = Date.now()) => Math.floor((ms - 5 * 36e5) / 864e5);
export const untilNext = (ms = Date.now()) => (dayNumber(ms) + 1) * 864e5 + 5 * 36e5 - ms;
export function pickDaily(day) {
  const [a, b] = plainFor(day),
    t = twistsFor(day);
  return {
    route: day % 2,
    questions: [a, ...t.slice(0, 3), b, ...t.slice(3)].map((x) => makeQuestion(x.topic, x.twist)),
  };
}
