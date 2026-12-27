/**
 * Run Di Fare: saves what players send into the "Run Di Fare: answer reviews" sheet,
 * and gives the game the answers and questions that have been reviewed.
 * Setup steps are in backend/README.md.
 */
const SHEET_ID = '1cvbOGL9mfg5buL4DwsxYOp3QLRVro3-gsNHJRMj9BAM';
const EMAILS_ON = false; // turn on together with EMAILS in src/config.js
const MAX_ROWS = 8000; // stops junk from filling the sheet
const MAX_PER_MINUTE = 200;

// Leaderboard names can't contain these. Add your own, in small letters with no spaces, then deploy a new version.
// BAD_ANYWHERE is blocked even inside a longer name. BAD_WORDS only as a whole word, so "Hancock" is fine.
const BAD_ANYWHERE = [
  'fuck', 'fuk', 'shit', 'bitch', 'cunt', 'pussy', 'puzzy', 'nigger', 'nigga', 'faggot', 'whore', 'penis', 'vagina', 'dildo',
  'asshole', 'motherf', 'hitler', 'nazi', 'rapist', 'pedophile', 'paedophile', 'porn', 'claat', 'claart', 'clawt', 'bumboc',
  'bomboc', 'bumbohole', 'bumboras', 'bomboras', 'rassclat', 'rasclat', 'bloodclat', 'pussyclat', 'rasshole', 'rashole',
  'battyman', 'battyboy', 'battybwoy', 'battybwai', 'chichiman', 'hoodie hole', 'sketel', 'mumahole', 'mamahole',
].map((w) => w.replace(/ /g, ''));
const BAD_WORDS = [
  'raas', 'rass', 'bumbo', 'bombo', 'batty', 'hood', 'cock', 'dick', 'cum', 'sex', 'sexy', 'rape', 'fag', 'slut', 'tits', 'ass',
  'arse', 'anus', 'kkk', 'coon', 'spic', 'chink', 'paki', 'coolie', 'tranny', 'sodomite', 'buggery', 'wank', 'twat', 'crap',
  'piss', 'admin', 'moderator',
];
// Matches a word with letters repeated, so "fuuuck" is caught, while "Niger" isn't taken for a slur.
const stretched_ = (w) => w.replace(/(.)\1*/g, (run, c) => (run.length > 1 ? c + '{2,}' : c + '+'));

/** The name to show, or '' if it can't go on the board. */
function name_(s) {
  const name = String(s == null ? '' : s).replace(/’/g, "'").replace(/\s+/g, ' ').trim();
  if (name.length < 2 || name.length > 16) return '';
  if (!/^[a-z0-9\u00c0-\u024f][a-z0-9\u00c0-\u024f '\-]*$/i.test(name) || !/[a-z\u00c0-\u024f]{2}/i.test(name)) return '';
  if ((name.match(/\d/g) || []).length > 4) return ''; // no phone numbers
  const plain = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f']/g, '');
  const swaps = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' };
  const read = plain.replace(/[0134578]/g, (d) => swaps[d]); // sh1t
  const forms = [plain, read, plain.replace(/1/g, 'l')];
  const bad = forms.some((f) => {
    const joined = f.replace(/[^a-z]/g, ''); // f u c k
    const words = f.split(/[^a-z]+/).concat(joined);
    return (
      BAD_ANYWHERE.some((w) => new RegExp(stretched_(w)).test(joined)) ||
      BAD_WORDS.some((w) => words.some((x) => new RegExp('^' + stretched_(w) + '$').test(x)))
    );
  });
  return bad ? '' : name;
}

const tab_ = (name) => SpreadsheetApp.openById(SHEET_ID).getSheetByName(name);
const reply_ = (data) => ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
const today_ = () => Utilities.formatDate(new Date(), 'America/Jamaica', 'yyyy-MM-dd');

// The same clean-up the game uses, so "Stringy  ONE!" and "stringy one" are one suggestion.
function norm_(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\bsaint\b/g, 'st')
    .replace(/^(the|a|an) /, '')
    .trim();
}
// Trims, limits length, and stops text from running as a formula.
function text_(s, max) {
  const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}
const plain_ = (s) => String(s).replace(/^'(?=[=+\-@])/, '');
function rows_(sheet, columns) {
  const n = sheet.getLastRow() - 1;
  const rows = n > 0 ? sheet.getRange(2, 1, n, columns).getValues() : [];
  while (rows.length && rows[rows.length - 1][0] === '') rows.pop(); // ignore empty formula rows
  return rows;
}
function busy_() {
  const cache = CacheService.getScriptCache();
  const n = Number(cache.get('hits') || 0) + 1;
  cache.put('hits', n, 60);
  return n > MAX_PER_MINUTE;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let result, alert;
  try {
    const raw = e.postData.contents;
    if (raw.length > 20000) return reply_({ ok: false });
    const body = JSON.parse(raw);
    const save = { answer: saveAnswer_, question: saveQuestion_, run: saveRun_, email: saveEmail_, board: saveBoard_, crew: saveCrew_, crewrun: saveCrewRun_, crewleave: leaveCrew_ }[body.type];
    if (!save) return reply_({ ok: false });
    lock.waitLock(8000);
    if (busy_()) return reply_({ ok: false });
    result = save(body);
    if (result.isNew) alert = alert_(body);
    delete result.isNew;
  } catch (err) {
    result = result || { ok: false };
  } finally {
    lock.releaseLock();
  }
  // Sent after the lock is let go, so other players don't wait. The suggestion is already saved if this fails.
  if (alert) {
    try {
      MailApp.sendEmail(alert);
    } catch (err) {
      console.error('Suggestion email failed: ' + err);
    }
  }
  return reply_(result);
}

// Emails each new suggestion to the addresses in the script property ALERT_TO (Project Settings > Script properties).
// Keep the addresses there, not here, because this code is public.
const ALERTS_A_DAY = 40; // stops spam from filling the inbox and using up Google's daily email allowance
// Copes with spaces, quotes, semicolons and new lines between the addresses.
const alertTo_ = () =>
  (String(PropertiesService.getScriptProperties().getProperty('ALERT_TO') || '').match(/[^\s,;<>"']+@[^\s,;<>"']+\.[^\s,;<>"']+/g) || []).join(',');
function alert_(b) {
  const props = PropertiesService.getScriptProperties(), to = alertTo_();
  if (!to) return null;
  const [day, count] = (props.getProperty('ALERTS_SENT') || '').split('|');
  const n = (day === today_() ? Number(count) : 0) + 1;
  if (n > ALERTS_A_DAY) return null;
  props.setProperty('ALERTS_SENT', today_() + '|' + n);
  // A space after each dot and colon stops a typed web address from becoming a link.
  const safe = (s, max) => plain_(text_(s, max)).replace(/([.:])(?=\S)/g, '$1 ');
  const isAnswer = b.type === 'answer';
  return {
    to,
    name: 'Run Di Fare',
    subject: isAnswer ? 'Run Di Fare: new answer suggested' : 'Run Di Fare: new question suggested',
    body:
      (isAnswer
        ? 'Suggested answer: ' + safe(b.a, 80) + '\nQuestion: ' + safe(b.q, 160)
        : 'Suggested question: ' + safe(b.q, 160) + '\nTheir answers: ' + safe(b.l, 700)) +
      '\n\nA player typed this, and nobody has checked it yet. The daily review will look at it.' +
      (n === ALERTS_A_DAY ? "\n\nThat's the last email for today. Any more will be in the sheet." : '') +
      '\n\nhttps://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit',
  };
}
// Run this once from the editor to allow sending. The Execution log says who it went to, or what to fix.
function testAlert() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL); // asks for any permission that wasn't ticked
  const to = alertTo_();
  if (!to) throw new Error('No email address found. In Project Settings > Script properties, add ALERT_TO, put the addresses in Value, and click Save script properties.');
  const failed = [];
  to.split(',').forEach((address) => {
    try {
      MailApp.sendEmail({ to: address, name: 'Run Di Fare', subject: 'Run Di Fare: test', body: 'Suggestion emails are working.' });
      console.log('Sent to ' + address);
    } catch (err) {
      failed.push(address + ': ' + err.message);
    }
  });
  if (failed.length) throw new Error('Could not send to ' + failed.join('; '));
}

function saveAnswer_(b) {
  const question = text_(b.q, 160), answer = text_(b.a, 80);
  const key = norm_(question) + '|' + norm_(answer);
  if (!norm_(question) || !norm_(answer)) return { ok: false };
  const sheet = tab_('Suggested answers'), rows = rows_(sheet, 11);
  const at = rows.findIndex((r) => r[10] === key);
  if (at >= 0) {
    // Seen before: count it, and leave the earlier decision alone.
    sheet.getRange(at + 2, 3).setValue(Number(rows[at][2] || 0) + 1);
    sheet.getRange(at + 2, 5).setValue(today_());
    return { ok: true, status: rows[at][5] };
  }
  if (rows.length >= MAX_ROWS) return { ok: false };
  sheet.getRange(rows.length + 2, 1, 1, 11).setValues([[question, answer, 1, today_(), today_(), 'New', '', '', '', '', key]]);
  return { ok: true, status: 'New', isNew: true };
}

function saveQuestion_(b) {
  const question = text_(b.q, 160), answers = text_(b.l, 700), key = norm_(question);
  if (!key || !answers) return { ok: false };
  const sheet = tab_('Suggested questions'), rows = rows_(sheet, 13);
  const at = rows.findIndex((r) => r[12] === key);
  if (at >= 0) {
    sheet.getRange(at + 2, 3).setValue(Number(rows[at][2] || 0) + 1);
    return { ok: true, status: rows[at][4] };
  }
  if (rows.length >= MAX_ROWS) return { ok: false };
  sheet.getRange(rows.length + 2, 1, 1, 13).setValues([[question, answers, 1, today_(), 'New', '', '', '', '', '', '', '', key]]);
  return { ok: true, status: 'New', isNew: true };
}

// Runs are added to totals. No record of the individual player or run is kept.
function saveRun_(b) {
  const day = String(b.day), total = Number(b.total);
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !(total >= 0 && total <= 28000) || !Array.isArray(b.answers)) return { ok: false };
  const days = tab_('Days'), list = rows_(days, 3), d = list.findIndex((r) => String(r[0]) === day);
  if (d >= 0) days.getRange(d + 2, 2, 1, 2).setValues([[Number(list[d][1]) + 1, Number(list[d][2]) + total]]);
  else days.getRange(list.length + 2, 1, 1, 3).setValues([[day, 1, total]]);

  const sheet = tab_('Answer counts'), rows = rows_(sheet, 5);
  b.answers.slice(0, 8).forEach((x) => {
    const question = text_(x[0], 160), answer = text_(x[1], 80), key = norm_(question) + '|' + norm_(answer);
    if (!norm_(question) || !norm_(answer)) return;
    const at = rows.findIndex((r) => r[4] === key);
    if (at >= 0) {
      rows[at][3] = Number(rows[at][3]) + 1;
      sheet.getRange(at + 2, 4).setValue(rows[at][3]);
    } else if (rows.length < MAX_ROWS) {
      const row = [question, answer, Number(x[2]) || '', 1, key];
      sheet.getRange(rows.length + 2, 1, 1, 5).setValues([row]);
      rows.push(row);
    }
  });
  return { ok: true };
}

// The leaderboard: one name and score per player per day. Put anything in the Hide column to take a name off.
const BOARD_DAYS = 7; // older days are deleted
const BOARD_MAX = 3000; // entries a day
const daysAgo_ = (n) => Utilities.formatDate(new Date(Date.now() - n * 864e5), 'America/Jamaica', 'yyyy-MM-dd');
function boardTab_() {
  const book = SpreadsheetApp.openById(SHEET_ID);
  let sheet = book.getSheetByName('Leaderboard');
  if (!sheet) {
    sheet = book.insertSheet('Leaderboard');
    sheet.getRange(1, 1, 1, 5).setValues([['Day', 'Name', 'Score', 'Player key', 'Hide']]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}
function saveBoard_(b) {
  const day = String(b.day), total = Number(b.total), id = String(b.id);
  // Someone who starts before midnight can finish after it.
  if (day !== today_() && day !== daysAgo_(1)) return { ok: false };
  if (!(total > 0 && total <= 28000 && total % 500 === 0) || !/^[a-z0-9-]{16,40}$/.test(id)) return { ok: false };
  const sheet = boardTab_(), rows = rows_(sheet, 5), now = rows.filter((r) => String(r[0]) === day);
  if (now.some((r) => r[3] === id)) return { ok: true }; // sent twice: the first one stands
  const name = name_(b.name);
  if (!name) return { ok: false, why: 'name' };
  if (now.some((r) => norm_(r[1]) === norm_(name))) return { ok: false, why: 'taken' };
  if (now.length >= BOARD_MAX) return { ok: false };
  const at = rows.length + 2;
  if (sheet.getMaxRows() < at) sheet.insertRowsAfter(sheet.getMaxRows(), 200);
  sheet.getRange(at, 1, 1, 2).setNumberFormat('@'); // keeps the day and a name like "3 May" as text
  sheet.getRange(at, 1, 1, 4).setValues([[day, name, total, id]]);
  const cutoff = daysAgo_(BOARD_DAYS), keep = rows.findIndex((r) => String(r[0]) >= cutoff);
  const old = keep < 0 ? rows.length : keep;
  if (old) sheet.deleteRows(2, old);
  CacheService.getScriptCache().remove('board' + day);
  return { ok: true };
}
// Never sends out the player keys.
function getBoard_(day) {
  const cache = CacheService.getScriptCache(), saved = cache.get('board' + day);
  if (saved) return JSON.parse(saved);
  const rows = rows_(boardTab_(), 5)
    .filter((r) => String(r[0]) === day && String(r[4]).trim() === '')
    .sort((a, b) => b[2] - a[2]);
  const board = { top: rows.slice(0, 20).map((r) => ({ n: String(r[1]), s: Number(r[2]) })), scores: rows.map((r) => Number(r[2])) };
  cache.put('board' + day, JSON.stringify(board), 30);
  return board;
}

// Crews: private boards that friends join with a link. Anyone with the link can see the nicknames and scores.
// To take down a crew or a nickname, put anything in its Hide column.
const CREWS_MAX = 5000, CREW_SIZE = 100, CREW_ROWS_MAX = 20000;
const CREW_CODE = /^[a-p]{10}$/, PLAYER_KEY = /^[a-z0-9-]{16,40}$/;
const CREW_TABS = {
  Crews: ['Crew code', 'Crew name', 'Started', 'Hide'],
  'Crew members': ['Crew code', 'Player key', 'Nickname', 'Joined', 'Hide'],
  'Crew scores': ['Day', 'Crew code', 'Player key', 'Score'],
};
function crewTab_(name) {
  const book = SpreadsheetApp.openById(SHEET_ID), heads = CREW_TABS[name];
  let sheet = book.getSheetByName(name);
  if (!sheet) {
    sheet = book.insertSheet(name);
    sheet.getRange(1, 1, 1, heads.length).setValues([heads]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}
const crewRows_ = (name) => rows_(crewTab_(name), CREW_TABS[name].length);
// Everything is stored as text, so a code or a date is never turned into a number.
function crewAdd_(name, used, lines) {
  const sheet = crewTab_(name), at = used + 2, need = at + lines.length - 1;
  if (sheet.getMaxRows() < need) sheet.insertRowsAfter(sheet.getMaxRows(), lines.length + 200);
  const range = sheet.getRange(at, 1, lines.length, lines[0].length);
  range.setNumberFormat('@');
  range.setValues(lines);
}
const shown_ = (cell) => String(cell).trim() === '';
const crewCache_ = (code, day) => 'crew' + code + day;
const crewChanged_ = (code) =>
  [today_(), daysAgo_(1)].forEach((d) => CacheService.getScriptCache().remove(crewCache_(code, d)));

// Starts a crew when there's no code, otherwise joins one.
function saveCrew_(b) {
  const id = String(b.id);
  if (!PLAYER_KEY.test(id)) return { ok: false };
  const name = name_(b.name);
  if (!name) return { ok: false, why: 'name' };
  const crews = crewRows_('Crews'), members = crewRows_('Crew members');
  if (members.length >= CREW_ROWS_MAX) return { ok: false };
  let code = String(b.code || ''), crew;
  if (code) {
    const found = CREW_CODE.test(code) && crews.find((r) => r[0] === code && shown_(r[3]));
    if (!found) return { ok: false };
    crew = String(found[1]);
    const inside = members.filter((r) => r[0] === code), me = inside.find((r) => r[1] === id);
    if (me) return { ok: true, code, crew, name: String(me[2]) }; // already in: the first nickname stands
    if (inside.some((r) => norm_(r[2]) === norm_(name))) return { ok: false, why: 'taken' };
    if (inside.length >= CREW_SIZE) return { ok: false, why: 'full' };
  } else {
    crew = name_(b.crew);
    if (!crew) return { ok: false, why: 'crew' };
    if (crews.length >= CREWS_MAX) return { ok: false };
    // Letters only, from a random id, so a code can't be guessed.
    code = Utilities.getUuid().replace(/-/g, '').slice(-10).replace(/./g, (c) => 'abcdefghijklmnop'[parseInt(c, 16)]);
    crewAdd_('Crews', crews.length, [[code, crew, today_()]]);
  }
  crewAdd_('Crew members', members.length, [[code, id, name, today_()]]);
  crewChanged_(code);
  return { ok: true, code, crew, name };
}
// One score a day for each crew the player is in. The first one stands.
function saveCrewRun_(b) {
  const day = String(b.day), total = Number(b.total), id = String(b.id);
  if (day !== today_() && day !== daysAgo_(1)) return { ok: false };
  if (!(total >= 0 && total <= 28000 && total % 500 === 0) || !PLAYER_KEY.test(id) || !Array.isArray(b.codes)) return { ok: false };
  const members = crewRows_('Crew members'), rows = crewRows_('Crew scores');
  const codes = [...new Set(b.codes.slice(0, 5).map(String))].filter(
    (code) =>
      members.some((r) => r[0] === code && r[1] === id) &&
      !rows.some((r) => String(r[0]) === day && r[1] === code && r[2] === id),
  );
  if (!codes.length) return { ok: true };
  if (rows.length + codes.length > CREW_ROWS_MAX) return { ok: false };
  crewAdd_('Crew scores', rows.length, codes.map((code) => [day, code, id, total]));
  const cutoff = daysAgo_(BOARD_DAYS), keep = rows.findIndex((r) => String(r[0]) >= cutoff);
  const old = keep < 0 ? rows.length : keep;
  if (old) crewTab_('Crew scores').deleteRows(2, old);
  codes.forEach(crewChanged_);
  return { ok: true };
}
function leaveCrew_(b) {
  const at = crewRows_('Crew members').findIndex((r) => r[0] === String(b.code) && r[1] === String(b.id));
  if (at >= 0) crewTab_('Crew members').deleteRows(at + 2, 1);
  crewChanged_(String(b.code));
  return { ok: true };
}
// Each member's score today (t) and since Monday (w). Never sends out the player keys.
function getCrew_(code, day) {
  if (!CREW_CODE.test(code)) return { gone: true };
  const cache = CacheService.getScriptCache(), saved = cache.get(crewCache_(code, day));
  if (saved) return JSON.parse(saved);
  const crew = crewRows_('Crews').find((r) => r[0] === code && shown_(r[3]));
  if (!crew) return { gone: true };
  const date = new Date(day + 'T00:00:00Z');
  const monday = new Date(date - ((date.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
  const scores = crewRows_('Crew scores').filter((r) => r[1] === code && String(r[0]) >= monday && String(r[0]) <= day);
  const members = crewRows_('Crew members')
    .filter((r) => r[0] === code && shown_(r[4]))
    .map((r) => {
      const mine = scores.filter((s) => s[2] === r[1]), now = mine.find((s) => String(s[0]) === day);
      return {
        n: String(r[2]),
        t: now ? Number(now[3]) : null,
        w: mine.length ? mine.reduce((sum, s) => sum + Number(s[3]), 0) : null,
      };
    });
  const result = { name: String(crew[1]), members };
  cache.put(crewCache_(code, day), JSON.stringify(result), 30);
  return result;
}

function saveEmail_(b) {
  const email = String(b.email || '').trim().toLowerCase();
  if (!EMAILS_ON || b.agreed !== true || email.length > 120 || !/^[^\s@=+\-][^\s@]*@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false };
  const sheet = tab_('Emails'), rows = rows_(sheet, 3);
  if (rows.some((r) => r[0] === email)) return { ok: true };
  if (rows.length >= MAX_ROWS) return { ok: false };
  sheet.getRange(rows.length + 2, 1, 1, 3).setValues([[email, today_(), '16 or older, emails about Run Di Fare']]);
  return { ok: true };
}

function doGet(e) {
  const day = String((e && e.parameter && e.parameter.day) || '');
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return reply_({ answers: [] });
  if (e.parameter.crew) return reply_(getCrew_(String(e.parameter.crew), day));
  if (e.parameter.board) return reply_(getBoard_(day));
  const cache = CacheService.getScriptCache(), saved = cache.get('live' + day);
  if (saved) return reply_(JSON.parse(saved));
  const answers = rows_(tab_('Suggested answers'), 11)
    .filter((r) => (r[5] === 'Accepted' || r[5] === 'Corrected') && r[6] && r[7] >= 1 && r[7] <= 4)
    .map((r) => ({ q: plain_(r[0]), a: String(r[6]), also: [plain_(r[1])], r: Number(r[7]) }));
  const airs = rows_(tab_('Suggested questions'), 13).find((r) => r[4] === 'Ready' && String(r[9]) === day);
  const live = { day, answers, question: airs ? [airs[0], airs[5], airs[6], airs[7], airs[8]].map(String) : null };
  const packed = JSON.stringify(live);
  if (packed.length < 90000) cache.put('live' + day, packed, 300);
  return reply_(live);
}
