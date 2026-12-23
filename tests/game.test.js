import test from 'node:test';
import assert from 'node:assert/strict';
import { find } from '../src/match.js';
import { Q } from '../src/questions.js';
import { ROUTES, TIERS, PAY, STOPS, pickDaily, pickFree } from '../src/rules.js';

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

test('the daily route is the same for everyone and repeats nothing until the bank runs out', () => {
  const per = Q.length / STOPS;
  assert.ok(Number.isInteger(per), 'keep the number of questions a multiple of 8');
  const start = per * 4100,
    used = [];
  for (let d = start; d < start + per; d++) {
    assert.deepEqual(pickDaily(d, Q.length), pickDaily(d, Q.length));
    used.push(...pickDaily(d, Q.length).qs);
  }
  assert.equal(new Set(used).size, Q.length);
});

test('a free run skips recent questions', () => {
  const recent = [...Array(24).keys()];
  const { qs } = pickFree(Q.length, recent);
  assert.equal(new Set(qs).size, STOPS);
  assert.ok(qs.every((i) => !recent.includes(i)));
});

test('routes have eight stops and every prize can be won', () => {
  for (const r of ROUTES) assert.equal(r.stops.length, STOPS);
  for (const t of Object.values(TIERS)) assert.ok(t[0][0] <= STOPS * PAY[4]);
});
