// Talks to the Google Sheet through backend/Code.gs. If it isn't set up, or the
// connection fails, the game carries on without it.
import { CONFIG } from './config.js';
import { Q, makeTopic } from './questions.js';
import { norm } from './match.js';

export const online = !!CONFIG.API;
const request = async (url, body, ms) => {
  const stop = new AbortController(),
    t = setTimeout(() => stop.abort(), ms);
  try {
    // text/plain keeps this a simple request, which Apps Script needs.
    const r = await fetch(url, {
      signal: stop.signal,
      ...(body && { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(body) }),
    });
    return await r.json();
  } finally {
    clearTimeout(t);
  }
};
/** Resolves to the script's reply, or null if it didn't arrive. */
export const send = (body) => (online ? request(CONFIG.API, body, 9000).catch(() => null) : Promise.resolve(null));

/** Adds reviewed answers to the bank. Returns the player-suggested question airing that day, if any. */
export function apply(live) {
  for (const { q, a, also = [], r } of live?.answers ?? []) {
    const topic = Q.find((x) => x.t === q);
    if (!topic || !a || !(r >= 1 && r <= 4)) continue;
    const names = [a, ...also].map(norm).filter(Boolean);
    const known = topic.a.find((x) => x.k.includes(names[0]));
    const fresh = names.filter((k) => !topic.a.some((x) => x.k.includes(k)));
    if (known) known.k.push(...fresh);
    else if (fresh.length) topic.a.push({ n: String(a), r, k: fresh });
  }
  const x = live?.question;
  if (!Array.isArray(x) || x.length !== 5 || !x.every((s) => typeof s === 'string' && s.trim())) return null;
  return makeTopic(x).a.length >= 8 ? x : null;
}
export const fetchLive = (day) =>
  online ? request(`${CONFIG.API}?day=${day}`, null, 3000).catch(() => null) : Promise.resolve(null);
/** A crew as { name, members: [{ n, t, w }] }, { gone: true } if there's no such crew, or null if it can't be reached. */
export const fetchCrew = (code, day) =>
  online
    ? request(`${CONFIG.API}?day=${day}&crew=${code}`, null, 9000)
        .then((b) => (b?.gone || Array.isArray(b?.members) ? b : null))
        .catch(() => null)
    : Promise.resolve(null);
/** Today's leaderboard as { top: [{ n, s }], scores }, best first, or null if it can't be reached. */
export const fetchBoard = (day) =>
  online
    ? request(`${CONFIG.API}?day=${day}&board=1`, null, 9000)
        .then((b) => (Array.isArray(b?.top) && Array.isArray(b.scores) ? b : null))
        .catch(() => null)
    : Promise.resolve(null);
