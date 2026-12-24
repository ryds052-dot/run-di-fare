// Picks the 8 questions for any date. Everyone gets the same 8, with no server:
// the date is the only input, and the whole bank is dealt out before any repeat.
import { Q, makeTopic } from './questions.js';
import { STOPS, rng, shuffle } from './rules.js';

/** Days before any question comes round again. */
export const CYCLE = Math.floor(Q.length / STOPS);
/** The stop that gives way when a player's question airs. */
export const GUEST = 4;

/** Jamaica's calendar, for everyone, wherever they are. Jamaica has no clock changes. */
export const dayNumber = (ms = Date.now()) => Math.floor((ms - 5 * 36e5) / 864e5);
export const untilNext = (ms = Date.now()) => (dayNumber(ms) + 1) * 864e5 + 5 * 36e5 - ms;
export const isoDay = (day) => new Date(day * 864e5).toISOString().slice(0, 10);

/** `guest` is a reviewed player question, as [prompt, obvious, decent, rare, genius]. */
export function pickDaily(day, guest) {
  const at = day % CYCLE;
  const questions = shuffle(Q.length, rng(Math.floor(day / CYCLE) * 7919 + 13))
    .slice(at * STOPS, (at + 1) * STOPS)
    .map((i) => Q[i]);
  if (guest) questions[GUEST] = makeTopic(guest);
  return { route: day % 2, questions };
}
