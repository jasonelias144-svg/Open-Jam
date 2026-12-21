'use strict';
/* The independent chorale bench: how good are Open Jam's harmonizations?

   The evaluator builds each exercise with the prototype's lesson builder
   (prototype/web/dist/lessons.js): a Bach chorale phrase with some voices
   masked. Each solver runs in its own process and receives only the masked
   tasks on stdin, never the lesson, the reference or a file name. The
   answers are then scored with this bench's own checks (lib/checks.cjs),
   which share no code with the prototype's checker.

     node bench/chorales/harness.cjs                   print the results
     node bench/chorales/harness.cjs --write FILE      save a baseline
     node bench/chorales/harness.cjs --check FILE      fail if anything differs

   The two settings here (BWV 269 and 347) are the prototype's development
   pieces: its harmonizer was built while looking at them. Results on them
   are not blind. Held-out chorales come next (README). */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const C = require('./lib/checks.cjs');

const ROOT = path.join(__dirname, '..', '..');
const DIST = path.join(ROOT, 'prototype', 'web', 'dist');
const WORKS = ['269', '347'];
const ASSIGNMENTS = ['A', 'T', 'AT', 'B', 'ATB'];
const PINNED = ['harmony.js', 'chorales.js', 'lessons.js'];
const SOLVERS = ['open-jam', 'naive', 'held'];
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

function lessons() {
  for (const f of ['ear', 'sound', 'band', 'player', 'phrases', 'mix', 'harmony', 'chorales', 'lessons']) {
    require(path.join(DIST, f + '.js'));
  }
  const L = globalThis.OpenJam.chorale, out = [];
  for (const work of WORKS) {
    for (let phrase = 0; phrase < 6; phrase++) {
      for (const open of ASSIGNMENTS) {
        const q = L.lesson(work, phrase, open);
        out.push({ id: `${work}/${phrase}/${open}`, work, phrase, open, task: q.task, reference: q.reference });
      }
    }
  }
  return out;
}

/* Run a solver in a separate process on the masked tasks only. Node's
   permission model lets it read nothing but its own file and harmony.js, so
   it cannot open the lessons, the chorale data or the baseline. */
function solverFile(name) { return path.join(__dirname, 'solvers', name + '.cjs'); }
function solverArgs(name, file = solverFile(name)) {
  return ['--permission', '--allow-fs-read=' + file, '--allow-fs-read=' + path.join(DIST, 'harmony.js'), file];
}
function solve(name, items, file = solverFile(name)) {
  const tasks = items.map(x => JSON.parse(JSON.stringify(x.task)));
  const r = spawnSync(process.execPath, solverArgs(name, file), {
    input: JSON.stringify(tasks), maxBuffer: 64 * 1024 * 1024, cwd: __dirname, env: {},
  });
  if (r.status !== 0) throw new Error(name + ' failed: ' + r.stderr);
  const answers = JSON.parse(r.stdout);
  if (!Array.isArray(answers) || answers.length !== tasks.length) {
    throw new Error(name + ' returned ' + (Array.isArray(answers) ? answers.length : 'no') + ' answers for ' + tasks.length + ' tasks');
  }
  return answers;
}

/* A wrong-pitch mutation of Bach's answer: one open cell moved a semitone,
   chosen deterministically from the task's id. */
function mutate(item) {
  const cells = [];
  for (const v of C.VOICES) item.task.voices[v].forEach((x, i) => { if (x === null) cells.push([v, i]); });
  const h = parseInt(sha256(item.id).slice(0, 8), 16);
  const [v, i] = cells[h % cells.length];
  const answer = JSON.parse(JSON.stringify(item.reference));
  answer[v][i] += (h >> 8) % 2 ? 1 : -1;
  return answer;
}

function addTally(into, tally) {
  for (const [k, t] of Object.entries(tally)) {
    const a = into[k] || (into[k] = { solver: 0, task: 0, opportunities: 0 });
    a.solver += t.solver; a.task += t.task; a.opportunities += t.opportunities;
  }
}

function score(items, answers) {
  const total = { tasks: items.length, valid: 0, fixedViolations: 0, events: {}, resemblance: { cells: 0, same: 0, columnsOpen: 0, sameChord: 0, bassCells: 0, sameBass: 0 } };
  const perTask = [];
  items.forEach((item, k) => {
    const answer = answers[k];
    const v = answer && !answer.error ? C.validity(item.task, answer) : { valid: false, fixedViolations: 0, problems: [answer && answer.error || 'no answer'] };
    const row = { id: item.id, valid: v.valid };
    if (v.valid) {
      total.valid++;
      const ev = C.events(item.task, answer, item.task.key);
      addTally(total.events, ev);
      row.events = Object.values(ev).reduce((s, t) => s + t.solver, 0);
      const r = C.resemblance(item.task, answer, item.reference);
      for (const key of Object.keys(total.resemblance)) total.resemblance[key] += r[key];
    } else {
      row.problems = v.problems;
    }
    total.fixedViolations += v.fixedViolations;
    perTask.push(row);
  });
  return { total, perTask };
}

const pct = (a, b) => (b ? Math.round(1000 * a / b) / 10 : null);

function summarize(s) {
  const t = s.total, e = {};
  for (const [k, x] of Object.entries(t.events).sort()) e[k] = { per100: pct(x.solver, x.opportunities), solver: x.solver, opportunities: x.opportunities, inGivenNotes: x.task };
  const r = t.resemblance;
  return {
    tasks: t.tasks, valid: t.valid, fixedViolations: t.fixedViolations,
    events: e,
    sameNoteAsBachPct: pct(r.same, r.cells),
    sameChordAsBachPct: pct(r.sameChord, r.columnsOpen),
    sameBassAsBachPct: pct(r.sameBass, r.bassCells),
  };
}

function runBench() {
  const items = lessons();
  const results = {};
  const answers = { bach: items.map(x => x.reference), 'bach-mutated': items.map(mutate) };
  for (const name of SOLVERS) answers[name] = solve(name, items);
  for (const [name, a] of Object.entries(answers)) {
    const s = score(items, a);
    results[name] = { summary: summarize(s), byAssignment: {}, byWork: {} };
    const part = test => {
      const idx = items.map((x, i) => (test(x) ? i : -1)).filter(i => i >= 0);
      return summarize(score(idx.map(i => items[i]), idx.map(i => a[i])));
    };
    for (const open of ASSIGNMENTS) results[name].byAssignment[open] = part(x => x.open === open);
    for (const work of WORKS) results[name].byWork[work] = part(x => x.work === work);
    results[name].perTask = s.perTask;
  }
  // How often a one-semitone change to Bach raises the count of flagged events.
  const bach = results.bach.perTask, mut = results['bach-mutated'].perTask;
  const detected = mut.filter((m, i) => m.valid && bach[i].valid && m.events > bach[i].events).length;
  return {
    about: 'Open Jam chorale bench (bench/chorales/README.md). Development pieces only: not blind.',
    node: process.version,
    pinned: Object.fromEntries(PINNED.map(f => [f, sha256(fs.readFileSync(path.join(DIST, f)))])),
    tasks: items.length,
    mutationsFlagged: { detected, of: mut.length },
    results,
  };
}

function differences(a, b, where = '') {
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') {
    return Object.is(a, b) ? [] : [where + ': baseline ' + JSON.stringify(a) + ', now ' + JSON.stringify(b)];
  }
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => differences(a[k], b[k], where + '/' + k));
}

if (require.main === module) {
  const [mode, file] = process.argv.slice(2);
  const result = runBench();
  if (mode === '--write') {
    fs.writeFileSync(file, JSON.stringify(result, null, 1) + '\n');
    console.log('wrote ' + file);
  } else if (mode === '--check') {
    const base = JSON.parse(fs.readFileSync(file, 'utf8'));
    const diff = differences({ pinned: base.pinned, mutationsFlagged: base.mutationsFlagged, results: base.results },
      { pinned: result.pinned, mutationsFlagged: result.mutationsFlagged, results: result.results });
    if (diff.length) {
      console.error('The chorale bench no longer matches ' + file + ':');
      for (const line of diff.slice(0, 40)) console.error('  ' + line);
      if (diff.length > 40) console.error('  … and ' + (diff.length - 40) + ' more');
      console.error('If a pinned file changed on purpose, rerun with --write and commit the new baseline in the same pull request.');
      process.exit(1);
    }
    console.log('chorale bench matches ' + path.basename(file) + ': ' + result.tasks + ' tasks, ' + Object.keys(result.results).length + ' answer sets');
  } else {
    const { results: r, ...head } = result;
    console.log(JSON.stringify(head, null, 1));
    for (const [name, x] of Object.entries(r)) console.log(name, JSON.stringify(x.summary));
  }
}

module.exports = { runBench, lessons, mutate, differences, solverArgs, solve };
