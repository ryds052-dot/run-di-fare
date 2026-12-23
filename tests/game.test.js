import test from 'node:test';
import assert from 'node:assert/strict';
import { find } from '../src/match.js';
import { Q } from '../src/questions.js';
import { ROUTES, TIERS, PAY, STOPS } from '../src/rules.js';
import { pickDaily, dayNumber, untilNext, judge, makeQuestion, PLAIN_DAYS, TWIST_DAYS } from '../src/daily.js';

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

test('two years of days: always 8 questions on 8 topics, all answerable', () => {
  const sets = new Set();
  for (let d = 20800; d < 20800 + 730; d++) {
    const { questions } = pickDaily(d);
    assert.equal(questions.length, STOPS);
    assert.equal(new Set(questions.map((x) => x.id.split('.')[0])).size, STOPS, `day ${d} repeats a topic`);
    for (const x of questions)
      for (const r of [1, 2, 3, 4])
        assert.ok(
          x.a.some((a) => a.r === r),
          `${x.t} ${x.rule}`,
        );
    sets.add(
      questions
        .map((x) => x.id)
        .sort()
        .join(),
    );
  }
  assert.equal(sets.size, 730, 'no two days are the same');
});

test('nothing repeats inside a cycle', () => {
  const run = (days, twisted) => {
    const start = days * Math.ceil(20800 / days);
    const ids = Array.from({ length: days }, (_, i) => pickDaily(start + i).questions)
      .flat()
      .filter((x) => !!x.rule === twisted)
      .map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length);
  };
  run(PLAIN_DAYS, false);
  run(TWIST_DAYS, true);
});

test('the day changes at midnight in Jamaica for everyone', () => {
  const midnight = Date.UTC(2026, 11, 24, 5);
  assert.equal(dayNumber(midnight) - dayNumber(midnight - 1), 1);
  assert.equal(untilNext(midnight - 6e4), 6e4);
});

test('twists are enforced, but any accepted name can satisfy them', () => {
  const deejay = Q.findIndex((x) => x.t.includes('deejay'));
  let i = 1;
  while (makeQuestion(deejay, i).rule !== 'Must start with C') i++;
  const x = makeQuestion(deejay, i);
  assert.equal(judge(x, 'Capleton').hit.n, 'Capleton');
  assert.equal(judge(x, 'Cobra').hit.n, 'Mad Cobra');
  assert.equal(judge(x, 'Beenie Man').real, 'Beenie Man');
  assert.deepEqual(judge(x, 'zzzz'), {});
});

test('routes have eight stops and every prize can be won', () => {
  for (const r of ROUTES) assert.equal(r.stops.length, STOPS);
  for (const t of Object.values(TIERS)) assert.ok(t[0][0] <= STOPS * PAY[4]);
});
