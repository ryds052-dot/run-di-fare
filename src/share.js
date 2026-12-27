// The words and links players send. Kept apart from the game so the wording is easy to find and change.
import { CONFIG } from './config.js';
import { TIERS, PAY, STOPS } from './rules.js';

const FLAGS = { London: '🇬🇧', Toronto: '🇨🇦', 'New York': '🇺🇸', Miami: '🇺🇸', 'Grand Cayman': '🇰🇾' };
const dollars = (n) => '$' + n.toLocaleString('en-US');
const FIRST = Date.parse(CONFIG.FIRST_DAY) / 864e5;

/** Which daily game this is: #1 is the day in CONFIG.FIRST_DAY. */
export const gameNo = (day) => day - FIRST + 1;
export const cityFor = (total) => TIERS.find(([min]) => total >= min)?.[1] ?? '';
const cityAfter = (total) => [...TIERS].reverse().find(([min]) => min > total)?.[1] ?? '';

/** The challenge at the bottom of the message and the picture. It always names the next place up. */
export const dareText = (total) =>
  !cityFor(total) ? 'Yuh can do better?' : cityAfter(total) ? `Bet yuh cyaan reach ${cityAfter(total)}` : 'Come tek mi crown';

/** A link that opens the game with this score to beat. It carries only the score and the game number. */
export const shareLink = (site, day, total) => `https://${site}/${total ? `?beat=${total}&g=${gameNo(day)}` : ''}`;

/** `fruits` is the row of emoji, one for each stop. */
export function shareText({ day, total, fruits, site }) {
  const city = cityFor(total);
  return [
    `🚕 *Run Di Fare* #${gameNo(day)}`,
    city ? `Mi reach ${city} ${FLAGS[city]} wid ${dollars(total)}` : `Mi still a yard wid ${dollars(total)} 😩`,
    fruits,
    '',
    `${STOPS} Jamaican questions. Obvious answers pay small. Rare ones fly yuh to London ✈️`,
    `${dareText(total)} ${!city ? '👇' : cityAfter(total) ? '👀' : '👑'}`,
    shareLink(site, day, total),
  ].join('\n');
}

export const inviteText = (crew, code, site) =>
  `🚕 Join mi crew "${crew}" pon Run Di Fare\n${STOPS} Jamaican questions a day. Mek wi see who can fly farthest ✈️\nhttps://${site}/?crew=${code}`;

/** What a link asked for: { beat: { total, game } } or { crew: code }. Anything odd is ignored. */
export function readLink(search) {
  const p = new URLSearchParams(search),
    total = Number(p.get('beat')),
    game = Number(p.get('g')),
    crew = p.get('crew') || '';
  const out = {};
  if (total > 0 && total <= STOPS * PAY[4] && total % PAY[1] === 0 && Number.isInteger(game) && game > 0)
    out.beat = { total, game };
  if (/^[a-p]{10}$/.test(crew)) out.crew = crew;
  return out;
}
