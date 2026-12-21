'use strict';
/* Tests for the chorale bench: node --test bench/chorales/test/chorales.test.cjs */

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const C = require('../lib/checks.cjs');
const fs = require('node:fs');
const os = require('node:os');
const { lessons, mutate, solverArgs, solve } = require('../harness.cjs');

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
  assert.deepEqual(C.sonority([79, 64, 60, 36]), { root: 0, name: 'major', complete: true });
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
  const run = () => spawnSync(process.execPath, solverArgs('open-jam'),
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

test('a chord missing its fifth is the same chord as the complete one', () => {
  const t = open([67], [43]);
  const ref = { S: [67], A: [62], T: [59], B: [43] };     // G major, complete
  const noFifth = { S: [67], A: [59], T: [55], B: [43] }; // G major, no D
  assert.equal(C.sonority(noFifth.S.concat(noFifth.A, noFifth.T, noFifth.B)).complete, false);
  assert.equal(C.resemblance(t, noFifth, ref).sameChord, 1);
  // A seventh chord without its fifth is still recognized.
  assert.deepEqual(C.sonority([65, 59, 55, 43]), { root: 7, name: 'dominant 7', complete: false });
});

test('a non-tertian column the given notes force is the task\'s', () => {
  // C, C sharp and D given with one free voice: no chord in the table holds all three.
  assert.equal(C.chordPossible([60, 61, 62], 1), false);
  assert.equal(C.chordPossible([60, 64], 2), true);
  const t = task({ S: [74], A: [61], T: [60], B: [null] });
  const ev = C.events(t, { S: [74], A: [61], T: [60], B: [48] }, key)['non-tertian'];
  assert.equal(ev.solver, 0);
  assert.equal(ev.opportunities, 0);
});

test('solvers run under the permission model and cannot read the lessons', () => {
  const args = solverArgs('open-jam');
  assert.equal(args[0], '--permission');
  const allowed = args.filter(a => a.startsWith('--allow-'));
  assert.equal(allowed.length, 2);
  assert.ok(allowed.every(a => a.startsWith('--allow-fs-read=')));
  assert.ok(!allowed.some(a => /lessons\.js|chorales\.js|baseline/.test(a)));
  // With the same flags, all of them, an attempt to read the lesson builder is refused.
  const lessonsFile = path.join(__dirname, '..', '..', '..', 'prototype', 'web', 'dist', 'lessons.js');
  const r = spawnSync(process.execPath, ['--permission', ...allowed,
    '-e', 'require("fs").readFileSync(' + JSON.stringify(lessonsFile) + ')'], { env: {} });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr.toString(), /ERR_ACCESS_DENIED/);
});

test('oblique motion is not parallel; direct fifths, leaps and non-chords are counted', () => {
  // The soprano holds G4 while the bass drops an octave: the fifth is kept,
  // but by oblique motion, so it is not a parallel fifth.
  const t2 = task({ S: [67, 67], A: [null, null], T: [null, null], B: [null, null] });
  const oblique = { S: [67, 67], A: [64, 64], T: [60, 60], B: [48, 36] };
  assert.equal(solver(t2, oblique, 'parallel fifths'), 0);
  // Outer voices in similar motion into a fifth, the soprano leaping a fifth.
  // The bass is open, so the fault is the solver's.
  const t3 = task({ S: [72, 79], A: [null, null], T: [null, null], B: [null, null] });
  const direct = { S: [72, 79], A: [67, 71], T: [64, 62], B: [48, 60] };
  assert.equal(solver(t3, direct, 'direct fifths or octaves (outer voices)'), 1);
  // With soprano and bass both given, the same fault is the task's.
  assert.equal(C.events(open([72, 79], [48, 60]), direct, key)['direct fifths or octaves (outer voices)'].task, 1);
  const t = open([72, 74], [48, 50]);
  // An alto leap of a minor seventh is flagged; a tenor leap of a sixth is not.
  const leaps = { S: [72, 74], A: [60, 70], T: [55, 64], B: [48, 50] };
  assert.equal(solver(t, leaps, 'augmented or large leap'), 1);
  // A column of C, D and E is no chord in the table.
  assert.equal(solver(open([76], [48]), { S: [76], A: [62], T: [60], B: [48] }, 'non-tertian'), 1);
});

test('a doubled leading tone the given notes force is the task\'s', () => {
  // B4 and B3 are given in C major, so the leading tone is doubled whatever the alto and bass do.
  const t = task({ S: [71], A: [null], T: [59], B: [null] });
  const ev = C.events(t, { S: [71], A: [67], T: [59], B: [43] }, key)['doubled leading tone'];
  assert.deepEqual([ev.solver, ev.task, ev.opportunities], [0, 1, 0]);
});

test('chordPossible counts free voices exactly', () => {
  assert.equal(C.chordPossible([60], 0), false);     // one note is no chord
  assert.equal(C.chordPossible([60, 62], 0), false); // C and D alone are no chord…
  assert.equal(C.chordPossible([60, 62], 1), true);  // …but D, F sharp and C is a dominant seventh without its fifth
  assert.equal(C.chordPossible([60, 64], 0), true);
});

test('the harness rejects a solver that returns the wrong number of answers, or none', () => {
  const items = lessons().slice(0, 2);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chorale-solver-'));
  try {
    for (const [body, pattern] of [['[1,2,3]', /returned 3 answers for 2 tasks/], ['null', /returned no answers for 2 tasks/]]) {
      const file = path.join(dir, 'bad.cjs');
      fs.writeFileSync(file, "process.stdin.resume(); process.stdin.on('end', () => process.stdout.write('" + body + "'));");
      assert.throws(() => solve('bad', items, file), pattern);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
