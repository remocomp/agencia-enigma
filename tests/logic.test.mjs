import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newProfile, migrate, pickNext, startCase, showHint, revealCurrent, finishCurrent, skipCurrent,
  dailyLeft, DAILY_NEW, setOutcome, setJoy, reportProblem, restoreExcluded, remaining, rankIndex,
  exportData, importData, stripNikud, toggleFav, markTold, totals, album
} from '../app/logic.js';

const CATS = ['lateral', 'mystery', 'logic', 'detail', 'visual'];
const mk = (n) => Array.from({ length: n }, (_, i) => ({ id: `r${i + 1}`, n: i + 1, cat: CATS[i % 5], level: 1 + (i % 5) }));
const D1 = '2026-12-06', D2 = '2026-12-07';
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

function closeOne(p, riddles, date, rand = Math.random) {
  const id = pickNext(p, riddles, date, rand);
  if (!id) return null;
  startCase(p, riddles.find((r) => r.id === id));
  const res = revealCurrent(p, date);
  finishCurrent(p);
  return { id, res };
}

test('daily limit: five new cases a day, then nothing until tomorrow', () => {
  const p = newProfile(); const rs = mk(30);
  for (let i = 0; i < DAILY_NEW; i++) assert.ok(closeOne(p, rs, D1));
  assert.equal(dailyLeft(p, D1), 0);
  assert.equal(pickNext(p, rs, D1), null);
  assert.equal(dailyLeft(p, D2), DAILY_NEW);
  assert.ok(pickNext(p, rs, D2));
});

test('a case in progress is kept until revealed, even after the limit', () => {
  const p = newProfile(); const rs = mk(30);
  for (let i = 0; i < DAILY_NEW - 1; i++) closeOne(p, rs, D1);
  const id = pickNext(p, rs, D1);
  startCase(p, rs.find((r) => r.id === id));
  showHint(p.current);
  assert.equal(pickNext(p, rs, D1), id, 'same case comes back');
  assert.equal(p.current.hints, 1, 'revealed hints are kept');
});

test('closing never repeats a case and gives one sticker each', () => {
  const p = newProfile(); const rs = mk(12);
  const ids = new Set();
  for (const d of ['2026-01-01', '2026-01-02', '2026-01-03']) {
    for (let i = 0; i < 5; i++) { const x = closeOne(p, rs, d); if (x) { assert.ok(!ids.has(x.id)); ids.add(x.id); assert.equal(x.res.sticker, true); } }
  }
  assert.equal(ids.size, 12);
  assert.equal(album(p, rs).length, 12);
  assert.equal(pickNext(p, rs, '2026-01-04'), null, 'all done: no pretend new cases');
});

test('revealing a closed case again (replay) gives no new sticker and uses no daily slot', () => {
  const p = newProfile(); const rs = mk(10);
  const { id } = closeOne(p, rs, D1);
  p.current = { id, hints: 0, revealed: false };
  const res = revealCurrent(p, D1);
  assert.equal(res.sticker, false);
  assert.equal(dailyLeft(p, D1), DAILY_NEW - 1);
});

test('skip: the case goes away for today and the next one is different', () => {
  const p = newProfile(); const rs = mk(10);
  const id = pickNext(p, rs, D1, () => 0);
  startCase(p, rs.find((r) => r.id === id));
  skipCurrent(p, D1);
  assert.equal(p.current, null);
  assert.equal(dailyLeft(p, D1), DAILY_NEW, 'skipping does not use a slot');
  const next = pickNext(p, rs, D1, () => 0);
  assert.notEqual(next, id);
});

test('reported cases leave normal play and can be restored', () => {
  const p = newProfile(); const rs = mk(3);
  reportProblem(p, 'r1', D1); reportProblem(p, 'r2', D1);
  assert.deepEqual(remaining(p, rs).map((r) => r.id), ['r3']);
  for (let i = 0; i < 20; i++) assert.equal(pickNext(p, rs, D1), 'r3');
  assert.equal(restoreExcluded(p), 2);
  assert.equal(remaining(p, rs).length, 3);
});

test('level starts at 3, rises when solved alone, falls gently otherwise, stays in 1..5', () => {
  const p = newProfile(); const r = { id: 'x', cat: 'logic', level: 3 };
  assert.equal(p.level, 3);
  setOutcome(p, 'x', 'solved'); assert.ok(p.level > 3);
  setOutcome(p, 'x', 'not'); assert.ok(p.level < 3 && p.level > 2.5, 'changing the answer replaces the old effect');
  setJoy(p, r, 'amazing'); assert.equal(p.level, 3, 'unsolved but loved: no penalty');
  for (let i = 0; i < 50; i++) setOutcome(p, 'y' + i, 'solved');
  assert.equal(p.level, 5);
});

test('enjoyment shifts category weights within limits', () => {
  const p = newProfile();
  for (let i = 0; i < 20; i++) setJoy(p, { id: 'a' + i, cat: 'mystery' }, 'amazing');
  for (let i = 0; i < 20; i++) setJoy(p, { id: 'b' + i, cat: 'logic' }, 'boring');
  assert.equal(p.catWeight.mystery, 2.5);
  assert.equal(p.catWeight.logic, 0.4);
  setJoy(p, { id: 'a0', cat: 'mystery' }, 'amazing'); // tapping again clears it
  assert.ok(p.catWeight.mystery < 2.5);
});

test('selection prefers liked categories and the current level, and mixes categories', () => {
  const p = newProfile(); const rs = [];
  for (let i = 0; i < 200; i++) rs.push({ id: 'q' + i, n: i + 1, cat: CATS[i % 5], level: 1 + (Math.floor(i / 5) % 5) });
  p.catWeight.mystery = 2.5; p.catWeight.logic = 0.4;
  let m = 0, l = 0, lv = 0;
  for (let k = 0; k < 400; k++) {
    const q = JSON.parse(JSON.stringify(p));
    const id = pickNext(q, rs, D1); const r = rs.find((x) => x.id === id);
    if (r.cat === 'mystery') m++; if (r.cat === 'logic') l++; if (Math.abs(r.level - 3) <= 1) lv++;
  }
  assert.ok(m > l * 3, `mystery ${m} vs logic ${l}`);
  assert.ok(lv > 300, `near level ${lv}/400`);
  p.recent = ['visual', 'visual'];
  let v = 0;
  for (let k = 0; k < 300; k++) { const id = pickNext(JSON.parse(JSON.stringify(p)), rs, D1); if (rs.find((x) => x.id === id).cat === 'visual') v++; }
  assert.ok(v < 25, `three visual in a row is rare (${v}/300)`);
});

test('ranks follow closed cases', () => {
  assert.equal(rankIndex(0), 0);
  assert.equal(rankIndex(4), 0);
  assert.equal(rankIndex(5), 1);
  assert.equal(rankIndex(120), 6);
  const p = newProfile(); const rs = mk(10);
  let ups = 0;
  for (const d of ['2026-01-01', '2026-01-02']) for (let i = 0; i < 5; i++) { const x = closeOne(p, rs, d); if (x?.res.rankUp != null) ups++; }
  assert.equal(ups, 1, 'reaching 5 cases ranks up once');
});

test('favorites, told stars and totals', () => {
  const p = newProfile();
  assert.equal(toggleFav(p, 'a'), true);
  markTold(p, 'a'); markTold(p, 'a');
  assert.deepEqual(totals(p), { closed: 0, told: 2, favs: 1 });
});

test('backup round trip and bad files', () => {
  const p = newProfile(); const rs = mk(10);
  closeOne(p, rs, D1);
  p.settings.listen = 'he';
  const back = importData(exportData(p));
  assert.deepEqual(back.seen, p.seen);
  assert.equal(back.settings.listen, 'he');
  assert.equal(importData('nope'), null);
  assert.equal(importData('{"app":"other","profile":{}}'), null);
});

test('migrate repairs broken or old profiles', () => {
  const p = migrate({ settings: { speed: 3, read: 'xx' }, level: 99, seen: [], current: { id: 5 } });
  assert.equal(p.settings.speed, 0.75);
  assert.equal(p.settings.read, 'pt');
  assert.equal(p.level, 5);
  assert.deepEqual(p.seen, {});
  assert.equal(p.current, null);
  assert.equal(migrate(null).level, 3);
  const d = newProfile();
  assert.equal(d.settings.read, 'pt'); assert.equal(d.settings.listen, 'pt'); assert.equal(d.settings.nikud, true); assert.equal(d.settings.speed, 0.75);
});

test('stripNikud keeps letters only', () => {
  assert.equal(stripNikud('שָׁלוֹם'), 'שלום');
});
