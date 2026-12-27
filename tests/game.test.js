import test from 'node:test';
import assert from 'node:assert/strict';
import { find } from '../src/match.js';
import { Q } from '../src/questions.js';
import { STAMPS, tally } from '../src/passport.js';
import { ROUTES, TIERS, PAY, STOPS } from '../src/rules.js';
import { pickDaily, dayNumber, untilNext, isoDay, CYCLE, GUEST } from '../src/daily.js';
import { match } from '../src/match.js';
import { apply } from '../src/cloud.js';
import { shareText, shareLink, readLink, dareText, gameNo } from '../src/share.js';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';

const q = (text) => Q.find((x) => x.t.includes(text));

test('every question has answers in all four tiers', () => {
  for (const x of Q)
    for (const r of [1, 2, 3, 4])
      assert.ok(
        x.a.some((a) => a.r === r),
        `${x.t}: tier ${r}`,
      );
});

test('no question is listed twice', () => assert.equal(new Set(Q.map((x) => x.t)).size, Q.length));

test('every accepted spelling finds its own answer', () => {
  for (const x of Q) {
    const seen = new Map();
    for (const a of x.a)
      for (const k of a.k) {
        assert.ok(k, `${x.t}: empty spelling in ${a.n}`);
        assert.ok(!seen.has(k) || seen.get(k) === a.n, `${x.t}: "${k}" is both ${seen.get(k)} and ${a.n}`);
        seen.set(k, a.n);
        assert.equal(find(x, k)?.n, a.n, `${x.t}: ${k}`);
      }
  }
});

test('typos, accents and extra words are forgiven', () => {
  assert.equal(find(q('Olympic'), 'usian bolt').n, 'Usain Bolt');
  assert.equal(find(q('capital town'), 'MoBay').n, 'Montego Bay');
  assert.equal(find(q('Caribbean island'), 'curacao').n, 'Curaçao');
  assert.equal(find(q('radio station'), 'Irie').n, 'Irie FM');
  assert.equal(find(q('record producer'), 'King Tubby').n, 'King Tubby');
});

test('wrong answers stay wrong', () => {
  for (const [text, a] of [
    ['National Hero', 'Bob Marley'],
    ['Prime Minister', 'Norman Manley'],
    ['type of mango', 'banana'],
    ['parish in', 'Montego Bay'],
    ['capital town', 'zz'],
  ])
    assert.equal(find(q(text), a), null, `${text}: ${a}`);
});

test('every day has 8 different questions, and the bank is used up before any repeat', () => {
  assert.equal(Q.length % STOPS, 0, 'keep the number of questions a multiple of 8');
  const start = CYCLE * Math.ceil(20800 / CYCLE);
  const seen = Array.from({ length: CYCLE }, (_, i) => pickDaily(start + i).questions).flat();
  assert.equal(new Set(seen).size, Q.length);
});

test('no question asks for certain letters', () => {
  for (const x of Q) assert.doesNotMatch(x.t, /start(s|ing)? with|end(s|ing)? with|letter/i);
});

test('the day changes at midnight in Jamaica for everyone', () => {
  const midnight = Date.UTC(2026, 11, 24, 5);
  assert.equal(dayNumber(midnight) - dayNumber(midnight - 1), 1);
  assert.equal(untilNext(midnight - 6e4), 6e4);
});

test('autocorrect fixes slips, sound-alikes and spacing, and says so', () => {
  for (const [text, typed, want] of [
    ['Olympic medal', 'usian bolt', 'Usain Bolt'],
    ['Olympic medal', 'Shelly Ann Frazer Price', 'Shelly-Ann Fraser-Pryce'],
    ['Olympic medal', 'Bolt Usain', 'Usain Bolt'],
    ['community in Kingston', 'trenchtown', 'Trench Town'],
    ['Reggae Boyz', 'theodor witmore', 'Theodore Whitmore'],
    ['bird you can see', 'docter burd', 'Doctor bird'],
  ]) {
    const r = match(q(text), typed);
    assert.equal(r.hit?.n, want, typed);
    assert.equal(r.fixed, true, typed);
  }
  assert.equal(match(q('Olympic medal'), 'Bolt').fixed, false);
});

test("autocorrect asks when it isn't sure, and leaves strangers alone", () => {
  assert.equal(match(q('National Hero'), 'bustermanty').near?.n, 'Alexander Bustamante');
  assert.deepEqual(match(q('National Hero'), 'Bob Marley'), {});
});

test('reviewed answers and player questions reach the game', () => {
  const guest = ['Name a test', 'one,two,three', 'four,five', 'six,seven', 'eight|8,nine'];
  const t = 'Name a type of mango';
  const got = apply({
    answers: [
      { q: t, a: 'Testy Mango', also: ['testie'], r: 3 },
      { q: t, a: 'Julie', also: ['joolee'], r: 1 },
      { q: t, a: 'Bad tier', r: 9 },
      { q: 'No such question', a: 'x', r: 1 },
    ],
    question: guest,
  });
  assert.equal(match(q(t), 'testie').hit.n, 'Testy Mango');
  assert.equal(match(q(t), 'joolee').hit.n, 'Julie');
  assert.equal(match(q(t), 'Bad tier').hit, undefined);
  assert.equal(pickDaily(20900, got).questions[GUEST].t, 'Name a test');
  assert.equal(apply({ question: ['Too', 'short', 'to', 'use', 'x'] }), null);
});

test('the sheet script counts repeats once, blocks formulas, and serves only reviewed rows', async () => {
  const tabs = {};
  const sheet = (name) => (tabs[name] ??= [[name]]);
  const tab = (name) => ({
    getLastRow: () => sheet(name).length,
    getRange: (row, col, rows = 1, cols = 1) => ({
      getValues: () =>
        Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => sheet(name)[row - 1 + r]?.[col - 1 + c] ?? ''),
        ),
      setValues: (v) =>
        v.forEach((line, r) => line.forEach((x, c) => ((sheet(name)[row - 1 + r] ??= [])[col - 1 + c] = x))),
      setValue: (x) => ((sheet(name)[row - 1] ??= [])[col - 1] = x),
      setNumberFormat() {},
    }),
    getMaxRows: () => 1000,
    setFrozenRows() {},
    deleteRows: (at, n) => sheet(name).splice(at - 1, n),
  });
  const props = {},
    mail = [];
  let mailDown = false;
  const store = new Map(),
    now = Date.now() - 60000;
  const ctx = vm.createContext({
    SpreadsheetApp: {
      openById: () => ({
        getSheetByName: (n) => (/^(Leaderboard|Crew)/.test(n) && !tabs[n] ? null : tab(n)),
        insertSheet: tab,
      }),
    },
    ScriptApp: { requireAllScopes() {}, AuthMode: { FULL: 1 } },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => props[k] ?? null,
        setProperty: (k, v) => (props[k] = v),
      }),
    },
    MailApp: {
      sendEmail(m) {
        if (mailDown) throw new Error('down');
        mail.push(m);
      },
    },
    console: { error() {}, log() {} },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => store.get(k) ?? null,
        put: (k, v) => store.set(k, String(v)),
        remove: (k) => store.delete(k),
      }),
    },
    ContentService: { createTextOutput: (s) => ({ setMimeType: () => JSON.parse(s) }), MimeType: { JSON: 1 } },
    Utilities: { getUuid: () => randomUUID(), formatDate: (d) => new Date(Date.UTC(2026, 11, 24) + (d - now)).toISOString().slice(0, 10) },
  });
  vm.runInContext(await readFile(new URL('../backend/Code.gs', import.meta.url), 'utf8'), ctx);
  const post = (body) => ctx.doPost({ postData: { contents: JSON.stringify(body) } });
  const get = (day) => ctx.doGet({ parameter: { day } });
  const same = { type: 'answer', q: 'Name a type of mango', a: 'Stringy One' };
  assert.equal(post(same).ok, true);
  assert.equal(post({ ...same, a: ' stringy  ONE! ' }).status, 'New');
  const rows = tabs['Suggested answers'];
  assert.equal(rows.length, 2);
  assert.equal(rows[1][2], 2);
  post({ ...same, a: '=IMPORTXML("x")' });
  assert.match(rows[2][1], /^'=/);
  assert.equal(get('2026-12-24').answers.length, 0);
  store.clear();
  rows[1].splice(5, 3, 'Accepted', 'Stringy', 2);
  assert.deepEqual(JSON.parse(JSON.stringify(get('2026-12-24').answers)), [
    { q: 'Name a type of mango', a: 'Stringy', also: ['Stringy One'], r: 2 },
  ]);
  assert.equal(post(same).status, 'Accepted');
  post({ type: 'run', day: '2026-12-24', total: 9000, answers: [['Name a type of mango', 'Julie', 1]] });
  post({ type: 'run', day: '2026-12-24', total: 1000, answers: [['Name a type of mango', 'Julie', 1]] });
  assert.deepEqual([...tabs['Days'][1]].slice(1, 3), [2, 10000]);
  assert.equal(tabs['Answer counts'][1][3], 2);
  assert.equal(post({ type: 'email', email: 'a@b.co', agreed: true }).ok, false, 'email sign-up is off by default');
  assert.equal(post({ type: 'junk' }).ok, false);

  assert.equal(mail.length, 0, 'no emails until ALERT_TO is set');
  props.ALERT_TO = 'a@example.com,b@example.com';
  const idea = { type: 'question', q: 'Name a bridge', l: 'Flat Bridge, see http://bad.example/x' };
  assert.deepEqual({ ...post(idea) }, { ok: true, status: 'New' });
  post(idea);
  assert.equal(mail.length, 1, 'a repeat is not emailed');
  assert.match(mail[0].body, /Name a bridge/);
  assert.doesNotMatch(mail[0].body, /http:\/\/bad|bad\.example/);
  props.ALERT_TO = ' "a@example.com";\n b@example.com ';
  ctx.testAlert();
  assert.deepEqual(
    mail.splice(1).map((m) => m.to),
    ['a@example.com', 'b@example.com'],
    'each address gets its own test',
  );
  mailDown = true;
  assert.throws(() => ctx.testAlert(), /Could not send to a@example.com: down/);
  assert.equal(post({ ...same, a: 'Number Eleven' }).ok, true, 'saved even when the email fails');
  mailDown = false;
  for (let i = 0; i < 60; i++) post({ ...same, a: `mango ${i}` });
  assert.ok(mail.length <= 40);
  assert.match(mail.at(-1).body, /last email for today/);

  const day = '2026-12-24',
    join = (name, total, id, on = day) => post({ type: 'board', day: on, name, total, id: id.padEnd(16, '0') }),
    board = () => JSON.parse(JSON.stringify(ctx.doGet({ parameter: { day, board: '1' } })));
  assert.deepEqual(board(), { top: [], scores: [] });
  tabs['Leaderboard'].push(['2026-12-01', 'Old', 500, 'x'], ['2026-12-23', 'Yesterday', 500, 'y']);
  assert.equal(join('Miss Ivy', 9000, 'a').ok, true);
  assert.ok(!tabs['Leaderboard'].some((r) => r[1] === 'Old'), 'old days are deleted');
  assert.ok(tabs['Leaderboard'].some((r) => r[1] === 'Yesterday'));
  assert.equal(join('Taxi Don', 12000, 'b').ok, true);
  assert.equal(join('Again', 28000, 'a').ok, true, 'a repeat is accepted but changes nothing');
  assert.equal(join('miss  IVY', 500, 'c').why, 'taken');
  for (const total of [0, 28500, 750, 'x']) assert.equal(join('Cheat', total, 'd').ok, false);
  assert.equal(join('Late', 500, 'e', '2026-12-20').ok, false);
  assert.deepEqual(board(), {
    top: [
      { n: 'Taxi Don', s: 12000 },
      { n: 'Miss Ivy', s: 9000 },
    ],
    scores: [12000, 9000],
  });
  tabs['Leaderboard'].find((r) => r[1] === 'Taxi Don')[4] = 'x';
  store.clear();
  assert.deepEqual(board().scores, [9000], 'hidden names are left out');

  const key = (k) => k.padEnd(16, '0'),
    crewPost = (body, k) => ({ ...post({ ...body, id: key(k) }) }),
    crew = (code) => JSON.parse(JSON.stringify(ctx.doGet({ parameter: { day, crew: code } })));
  const made = crewPost({ type: 'crew', crew: 'Family Chat', name: 'Miss Ivy' }, 'a');
  assert.match(made.code, /^[a-p]{10}$/);
  assert.equal(crewPost({ type: 'crew', crew: 'raas', name: 'Ivy' }, 'a').why, 'crew');
  assert.equal(crewPost({ type: 'crew', code: made.code, name: 'miss ivy' }, 'b').why, 'taken');
  assert.equal(crewPost({ type: 'crew', code: made.code, name: 'fuuuck' }, 'b').why, 'name');
  assert.equal(crewPost({ type: 'crew', code: 'aaaaaaaaaa', name: 'Don' }, 'b').ok, false);
  assert.equal(crewPost({ type: 'crew', code: made.code, name: 'Don' }, 'b').crew, 'Family Chat');
  assert.equal(crewPost({ type: 'crew', code: made.code, name: 'Other' }, 'b').name, 'Don', 'joining twice changes nothing');
  const drive = (total, k, on = day) => crewPost({ type: 'crewrun', codes: [made.code], day: on, total }, k);
  tabs['Crew scores'] = [['Day'], ['2026-12-01', made.code, key('a'), 500], ['2026-12-20', made.code, key('a'), 9500]];
  drive(4000, 'a', '2026-12-23');
  drive(9000, 'a');
  drive(28000, 'a');
  drive(5000, 'stranger');
  assert.equal(drive(750, 'b').ok, false);
  assert.ok(!tabs['Crew scores'].some((r) => r[0] === '2026-12-01'), 'old days are deleted');
  assert.deepEqual(crew(made.code), {
    name: 'Family Chat',
    members: [
      { n: 'Miss Ivy', t: 9000, w: 13000 }, // the 20th was last week
      { n: 'Don', t: null, w: null },
    ],
  });
  crewPost({ type: 'crewleave', code: made.code }, 'b');
  assert.equal(crew(made.code).members.length, 1);
  assert.deepEqual(crew('aaaaaaaaaa'), { gone: true });

  const ok = (n) => ctx.name_(n) !== '';
  for (const n of [
    'Hancock',
    'Dickson',
    'Cassandra',
    'Niger Star',
    'Nigel',
    "D'Angelo",
    'José',
    'Bumblebee',
    'Ras Tafari',
    'Usain 876',
    'Hoodlum',
    'Essex Hall',
    'Claudette',
  ])
    assert.ok(ok(n), `${n} should be allowed`);
  for (const n of [
    'fuuuck',
    'F u c k',
    'sh1t',
    'Bumboclaat',
    'b0mbocl4at',
    'raas',
    'Rasss',
    'big batty',
    'n1gga',
    'x',
    '<b>hi</b>',
    '=SUM',
    'go.to',
    '8761234567',
    'call 8765551',
    'way too long a name here',
    'фuck',
  ])
    assert.ok(!ok(n), `${n} should be blocked`);
  assert.equal(ctx.doPost({ postData: { contents: 'not json' } }).ok, false);
});

test('the shared message explains the game, dares the reader and links to the score', () => {
  const day = Date.parse('2026-12-26') / 864e5,
    msg = (total) => shareText({ day, total, fruits: '🍈⬜🍋🫒🍋🍋⬜🍋', site: 'rundifare.com' });
  assert.equal(gameNo(day), 3);
  assert.match(msg(6500), /#3\nMi reach Grand Cayman 🇰🇾 wid \$6,500\n/);
  assert.match(msg(6500), /Bet yuh cyaan reach Miami 👀\nhttps:\/\/rundifare\.com\/\?beat=6500&g=3$/);
  assert.match(msg(500), /still a yard/);
  assert.equal(dareText(28000), 'Come tek mi crown');
  assert.equal(shareLink('x.co', day, 0), 'https://x.co/');
  assert.deepEqual(readLink('?beat=6500&g=3'), { beat: { total: 6500, game: 3 } });
  assert.deepEqual(readLink('?crew=abcdefghij'), { crew: 'abcdefghij' });
  for (const s of ['', '?beat=999999&g=3', '?beat=6501&g=3', '?beat=500', '?crew=<b>', '?beat=x&g=y'])
    assert.deepEqual(readLink(s), {}, s);
});

test('routes have eight stops and every prize can be won', () => {
  for (const r of ROUTES) assert.equal(r.stops.length, STOPS);
  assert.ok(TIERS[0][0] <= STOPS * PAY[4]);
});

test('passport counts stamps and days in a row', () => {
  const book = { 10: 'London', 11: '', 12: 'Miami', 14: 'London', 15: 'London' };
  assert.deepEqual(tally(book, 15), { count: { London: 3, Miami: 1 }, streak: 2, places: 2 });
  assert.equal(tally(book, 16).streak, 2);
  assert.equal(tally(book, 17).streak, 0);
  for (const [, city] of TIERS) assert.ok(STAMPS[city], city);
});
