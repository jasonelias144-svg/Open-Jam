'use strict';
/* Independent part-writing checks for the chorale bench.

   Written separately from prototype/web/dist/harmony.js and sharing no code
   with it, so a fault in one can show up in the other. Each check counts
   events against the opportunities it had, so solvers can be compared fairly.

   A grid is {S, A, T, B}: four arrays of MIDI pitches, one entry per quarter
   beat. Only cells that were open in the task are the solver's; events that
   involve only given notes are counted apart, because the solver could not
   avoid them. */

const VOICES = ['S', 'A', 'T', 'B'];
// Common classroom ranges (soprano C4–G5, alto G3–D5, tenor C3–G4, bass E2–D4).
const RANGE = { S: [60, 79], A: [55, 74], T: [48, 67], B: [40, 62] };
const PAIRS = [];
for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) PAIRS.push([VOICES[i], VOICES[j]]);

const pc = n => ((n % 12) + 12) % 12;

/* Tertian sonorities, by pitch-class set relative to a root: triads (complete,
   or root and third only) and seventh chords (complete, or without the
   fifth). `name` is the chord's quality; `complete` says whether the fifth is
   there. Two columns are the same chord when root and quality agree. */
const SHAPE_LIST = [
  // Order matters: a set that fits several shapes keeps the first.
  ['major', [0, 4, 7]], ['minor', [0, 3, 7]], ['diminished', [0, 3, 6]],
  ['dominant 7', [0, 4, 7, 10]], ['minor 7', [0, 3, 7, 10]], ['major 7', [0, 4, 7, 11]],
  ['half-diminished 7', [0, 3, 6, 10]], ['diminished 7', [0, 3, 6, 9]],
  ['dominant 7', [0, 4, 10], false], ['minor 7', [0, 3, 10], false], ['major 7', [0, 4, 11], false],
  ['major', [0, 4], false], ['minor', [0, 3], false],
  ['augmented', [0, 4, 8]],
];
const SHAPES = (() => {
  const out = new Map();
  for (const [name, ivs, complete = true] of SHAPE_LIST) {
    for (let root = 0; root < 12; root++) {
      const mask = ivs.reduce((m, i) => m | (1 << pc(root + i)), 0);
      if (!out.has(mask)) out.set(mask, { root, name, complete });
    }
  }
  return out;
})();
const MASKS = [...SHAPES.keys()];
const bits = m => { let c = 0; for (; m; m &= m - 1) c++; return c; };
const maskOf = notes => notes.reduce((m, n) => m | (1 << pc(n)), 0);
function sonority(column) {
  return SHAPES.get(maskOf(column)) || null;
}
/* Could `free` more notes, added to the given ones, make a chord this table
   accepts? If not, a non-tertian column is forced by the task. */
function chordPossible(given, free) {
  const g = maskOf(given);
  return MASKS.some(m => (m & g) === g && bits(m & ~g) <= free);
}

function columns(grid) {
  const n = grid.S.length;
  return Array.from({ length: n }, (_, i) => VOICES.map(v => grid[v][i]));
}

/* Is the answer a valid completion of the task? */
function validity(task, answer) {
  const problems = [];
  const n = task.voices.S.length;
  let fixedViolations = 0, missing = 0, outOfMidi = 0;
  for (const v of VOICES) {
    const a = answer && answer[v];
    if (!Array.isArray(a) || a.length !== n) { problems.push(v + ': wrong length'); continue; }
    a.forEach((x, i) => {
      const given = task.voices[v][i];
      if (!Number.isInteger(x)) missing++;
      else if (x < 24 || x > 96) outOfMidi++;
      if (given !== null && x !== given) fixedViolations++;
    });
  }
  if (missing) problems.push(missing + ' cells empty');
  if (outOfMidi) problems.push(outOfMidi + ' pitches outside MIDI 24–96');
  if (fixedViolations) problems.push(fixedViolations + ' given notes changed');
  return { valid: problems.length === 0, problems, fixedViolations, missing };
}

/* Count part-writing events. `open[v][i]` says whether cell i of voice v was
   the solver's to write. An event is the solver's if it involves at least one
   open cell; otherwise it is the task's. */
function events(task, answer, key) {
  const open = Object.fromEntries(VOICES.map(v => [v, task.voices[v].map(x => x === null)]));
  const cols = columns(answer), n = cols.length;
  const tally = {};
  // mine: true for the solver's event, false for an event among given notes
  // only, null for no event. Opportunities count only the solver's chances.
  const count = (name, mine, opportunities = 1) => {
    const t = tally[name] || (tally[name] = { solver: 0, task: 0, opportunities: 0 });
    t.opportunities += opportunities;
    if (mine === true) t.solver++;
    else if (mine === false) t.task++;
  };
  const isOpen = (v, i) => open[v][i];
  const leading = pc(key.tonic + 11); // raised seventh degree, in major and minor
  for (let i = 0; i < n; i++) {
    const col = cols[i];
    for (const [k, v] of VOICES.entries()) {
      if (!isOpen(v, i)) continue;
      const [lo, hi] = RANGE[v];
      count('range', col[k] < lo || col[k] > hi ? true : null);
    }
    for (let k = 0; k < 3; k++) {
      const mine = isOpen(VOICES[k], i) || isOpen(VOICES[k + 1], i);
      if (!mine) continue;
      count('crossing', col[k] < col[k + 1] ? true : null);
      if (k < 2) count('spacing', col[k] - col[k + 1] > 12 ? true : null);
    }
    const anyOpen = VOICES.some(v => isOpen(v, i));
    if (anyOpen) {
      const given = VOICES.map((v, k) => (isOpen(v, i) ? null : col[k])).filter(x => x !== null);
      const free = 4 - given.length;
      // A fault the given notes force is the task's, not the solver's.
      const forcedChord = !chordPossible(given, free);
      const forcedDouble = given.filter(x => pc(x) === leading).length > 1;
      count('non-tertian', sonority(col) === null ? !forcedChord : null, forcedChord ? 0 : 1);
      count('doubled leading tone', col.filter(x => pc(x) === leading).length > 1 ? !forcedDouble : null, forcedDouble ? 0 : 1);
    }
    if (i === 0) continue;
    const prev = cols[i - 1];
    for (const [k, v] of VOICES.entries()) {
      if (!(isOpen(v, i) || isOpen(v, i - 1))) continue;
      const leap = Math.abs(col[k] - prev[k]);
      count('augmented or large leap', leap === 6 || leap > 12 || (v !== 'B' && leap > 9) ? true : null, 1);
    }
    for (const [a, b] of PAIRS) {
      const ka = VOICES.indexOf(a), kb = VOICES.indexOf(b);
      const mine = isOpen(a, i) || isOpen(b, i) || isOpen(a, i - 1) || isOpen(b, i - 1);
      const da = col[ka] - prev[ka], db = col[kb] - prev[kb];
      if (da === 0 && db === 0) continue; // a held chord moves nothing
      const before = Math.abs(prev[ka] - prev[kb]) % 12, after = Math.abs(col[ka] - col[kb]) % 12;
      const perfect = after === 7 || after === 0;
      const similar = da * db > 0, contrary = da * db < 0;
      const opp = mine ? 1 : 0, kept = perfect && before === after;
      // Every moving pair is one opportunity for each of these.
      count('parallel fifths', kept && after === 7 && similar ? mine : null, opp);
      count('parallel octaves', kept && after === 0 && similar ? mine : null, opp);
      count('contrary fifths or octaves', kept && contrary ? mine : null, opp);
      if (a === 'S' && b === 'B') {
        const direct = perfect && before !== after && similar && Math.abs(da) > 2;
        count('direct fifths or octaves (outer voices)', direct ? mine : null, opp);
      }
    }
  }
  return tally;
}

/* Resemblance to a reference completion, on the solver's open cells only. */
function resemblance(task, answer, reference) {
  let cells = 0, same = 0, columnsOpen = 0, sameChord = 0, bassCells = 0, sameBass = 0;
  const n = task.voices.S.length;
  for (let i = 0; i < n; i++) {
    const anyOpen = VOICES.some(v => task.voices[v][i] === null);
    if (anyOpen) {
      columnsOpen++;
      const a = sonority(VOICES.map(v => answer[v][i])), b = sonority(VOICES.map(v => reference[v][i]));
      if (a && b && a.root === b.root && a.name === b.name) sameChord++;
    }
    for (const v of VOICES) {
      if (task.voices[v][i] !== null) continue;
      cells++;
      if (answer[v][i] === reference[v][i]) same++;
      if (v === 'B') { bassCells++; if (pc(answer.B[i]) === pc(reference.B[i])) sameBass++; }
    }
  }
  return { cells, same, columnsOpen, sameChord, bassCells, sameBass };
}

module.exports = { VOICES, RANGE, pc, sonority, chordPossible, validity, events, resemblance };
