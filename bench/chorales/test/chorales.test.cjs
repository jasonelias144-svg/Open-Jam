'use strict';
/* Tests for the chorale bench: node --test bench/chorales/test/chorales.test.cjs */

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const C = require('../lib/checks.cjs');
const { lessons, mutate } = require('../harness.cjs');

const key = { tonic: 0, mode: 'major' };
const task = voices => ({ key, meter: 4, pickup: 0, hold: 1, cadence: { ...key, approach: 'dominant' }, figures: null, voices });
const open = (S, B) => task({ S, A: S.map(() => null), T: S.map(() => null), B });
const solver = (t, a, name) => (C.events(t, a, key)[name] || { solver: 0, task: 0 }).solver;

test('parallel fifths in similar motion are the solver\'s, contrary ones are counted apart', () => {
  const t = open([72, 74], [48, 50]);
  // Every voice rises a step: the alto is a fifth above the tenor and a
  // twelfth above the bass, so there are two parallel fifths (A–T, A–B).
  const similar = { S: [72, 74], A: [67, 69], T: [60, 62], B: [48, 50] };
  assert.equal(solver(t, similar, 'parallel fifths'), 2);
  // Now the tenor falls instead (C4 to D3): the alto–tenor fifth is kept by
  // contrary motion, which is counted apart.
  // (Alto and bass still rise in parallel fifths, so one remains.)
  const contrary = { S: [72, 74], A: [67, 69], T: [60, 50], B: [48, 50] };
  assert.equal(solver(t, contrary, 'parallel fifths'), 1);
  assert.ok(solver(t, contrary, 'contrary fifths or octaves') >= 1);
});

test('a held chord has no motion, so no parallels', () => {
  const t = open([72, 72], [48, 48]);
  const held = { S: [72, 72], A: [67, 67], T: [64, 64], B: [48, 48] };
  const ev = C.events(t, held, key);
  assert.equal(ev['parallel octaves'], undefined);
  assert.equal(ev['parallel fifths'], undefined);
});

test('faults among given notes only are not the solver\'s', () => {
  // Soprano and bass are given and move in parallel octaves; alto and tenor are open.
  const t = open([72, 74], [48, 50]);
  const a = { S: [72, 74], A: [64, 65], T: [55, 57], B: [48, 50] };
  const ev = C.events(t, a, key)['parallel octaves'];
  assert.equal(ev.task, 1);
});

test('crossing, spacing and range are flagged on open cells', () => {
  const t = open([72], [48]);
  assert.equal(solver(t, { S: [72], A: [55], T: [60], B: [48] }, 'crossing'), 1);
  assert.equal(solver(t, { S: [72], A: [58], T: [55], B: [48] }, 'spacing'), 1);
  assert.equal(solver(t, { S: [72], A: [76], T: [70], B: [48] }, 'range'), 2);
});

test('validity catches changed given notes and empty cells', () => {
  const t = open([72, 74], [48, 50]);
  const changed = C.validity(t, { S: [72, 75], A: [64, 65], T: [55, 57], B: [48, 50] });
  assert.equal(changed.valid, false);
  assert.equal(changed.fixedViolations, 1);
  assert.equal(C.validity(t, { S: [72, 74], A: [64, null], T: [55, 57], B: [48, 50] }).valid, false);
  assert.equal(C.validity(t, { S: [72, 74], A: [64, 65], T: [55, 57], B: [48, 50] }).valid, true);
});

test('chords are recognized whatever their spacing, and the leading tone is the raised seventh', () => {
  assert.deepEqual(C.sonority([79, 64, 60, 36]), { root: 0, name: 'major' });
  assert.equal(C.sonority([60, 61, 62, 63]), null);
  const t = open([71], [43]);
  assert.equal(solver(t, { S: [71], A: [71 - 12], T: [62], B: [43] }, 'doubled leading tone'), 1);
});

test('resemblance counts only open cells', () => {
  const t = open([72, 74], [48, 50]);
  const ref = { S: [72, 74], A: [64, 65], T: [55, 57], B: [48, 50] };
  const r = C.resemblance(t, { S: [72, 74], A: [64, 67], T: [55, 57], B: [48, 50] }, ref);
  assert.equal(r.cells, 4);
  assert.equal(r.same, 3);
});

test('the solver process sees only masked tasks, and answers deterministically', () => {
  const items = lessons().slice(0, 3);
  for (const x of items) {
    assert.deepEqual(Object.keys(x.task).sort(), ['cadence', 'figures', 'hold', 'key', 'meter', 'pickup', 'voices']);
    assert.ok(Object.values(x.task.voices).some(v => v.includes(null)));
  }
  const run = () => spawnSync(process.execPath, [path.join(__dirname, '..', 'solvers', 'open-jam.cjs')],
    { input: JSON.stringify(items.map(x => x.task)), env: {} }).stdout.toString();
  assert.equal(run(), run());
  assert.equal(JSON.parse(run()).length, 3);
});

test('a mutation moves exactly one open cell by a semitone', () => {
  const [x] = lessons();
  const m = mutate(x);
  let moved = 0;
  for (const v of C.VOICES) m[v].forEach((n, i) => {
    if (n !== x.reference[v][i]) {
      moved++;
      assert.equal(x.task.voices[v][i], null);
      assert.equal(Math.abs(n - x.reference[v][i]), 1);
    }
  });
  assert.equal(moved, 1);
});
