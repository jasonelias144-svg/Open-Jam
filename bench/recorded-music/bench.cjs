'use strict';
/* The recorded-music bench: how well does Open Jam's ear follow music it did
   not play along with from the start, such as solo Bach coming from a stereo?

   For each piece and variant it renders the first minute of the score as
   audio, feeds that audio to the prototype's own Ear, PlayerClock and Band as
   the "Listen & play" mode does, and scores the result against the beat grid
   the score defines. The engine receives the audio and the band's settings,
   never the score.

     node bench/recorded-music/bench.cjs                  print the results
     node bench/recorded-music/bench.cjs --clock Pulse    the same, with the original pulse
     node bench/recorded-music/bench.cjs --write FILE     save them as a baseline
     node bench/recorded-music/bench.cjs --check FILE     fail if they differ */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { parseMidi } = require('./lib/midi.cjs');
const { render } = require('./lib/synth.cjs');
const { makeWarp, scoreRun, medianOf } = require('./lib/score.cjs');

const HERE = __dirname;
const ENGINE = ['ear.js', 'sound.js', 'band.js', 'player.js'].map(f => path.join(HERE, '..', '..', 'prototype', 'web', 'dist', f));
const sha256 = data => crypto.createHash('sha256').update(data).digest('hex');

function loadEngine() {
  for (const f of ENGINE) require(f);
  return globalThis.OpenJam;
}

/* Mirrors the microphone path in prototype/web/dist/studio.js: begin(),
   setupEar() and step() build a PlayerClock with the default setup (not
   steady), feed it the ear's hits, and on every tick hand over a returning
   pulse and schedule the band 92 ms ahead, with harmony from the ear. Blocks
   are 16 ms, as in research/studio.cjs. This is a copy of that loop, not a
   call into it: a change to the loop in studio.js must be copied here by
   hand. The one addition is a time stamp on every frame, for scoring. */
function listen(J, wave, rate, options, clock = 'PlayerClock') {
  if (clock !== 'PlayerClock' && clock !== 'Pulse') throw new Error('unknown clock ' + clock);
  const pulse = new J[clock]();
  if (clock === 'PlayerClock') pulse.steady = J.setup().steady;
  const band = new J.Band(pulse, options);
  const frames = [], steps = [], locks = [];
  const ear = new J.Ear(rate, {
    harmonic: true,
    onHit: (t, w) => {
      const before = pulse.p;
      if (pulse.hit(t, w) && !before && pulse.p) locks.push(t);
    },
  });
  const block = Math.round(rate * 0.016);
  for (let i = 0; i < wave.length; i += block) {
    const now = (i + block) / rate;
    ear.push(wave.subarray(i, i + block), i / rate);
    const playing = pulse.tick(now);
    frames.push({ t: now, p: pulse.p || 0 });
    if (!playing) continue;
    if (pulse.transfer) pulse.transfer(band, now, now + 0.092);
    band.advance(now, now + 0.092, () => ear.note, m => steps.push({ time: m.time, p: m.p, off: m.off, sounding: m.notes.length > 0 }));
  }
  return { frames, steps, locks };
}

/* The notes of the first `musicSeconds` of a piece, placed in performance time. */
function perform(midi, warp, lead, musicSeconds) {
  const notes = [];
  for (const n of midi.notes) {
    const start = warp.tau(n.start);
    if (start >= musicSeconds) continue;
    notes.push({ key: n.key, vel: n.vel, start: lead + start, end: lead + Math.min(musicSeconds, warp.tau(n.end)) });
  }
  return notes;
}

function runBench({ only, clock } = {}) {
  const cases = JSON.parse(fs.readFileSync(path.join(HERE, 'cases.json'), 'utf8'));
  const J = loadEngine();
  const { rate, leadSeconds: lead, musicSeconds, tailSeconds } = cases;
  const results = [];
  for (const piece of cases.pieces) {
    if (only && !piece.id.startsWith(only)) continue;
    const bytes = fs.readFileSync(path.join(HERE, piece.file));
    if (sha256(bytes) !== piece.sha256) throw new Error(piece.file + ' does not match its SHA-256 in cases.json');
    const midi = parseMidi(bytes);
    for (const variant of cases.variants) {
      const warp = makeWarp(variant.tempo, midi.seconds(midi.endTick) + 1);
      const notes = perform(midi, warp, lead, musicSeconds);
      const end = Math.max(...notes.map(n => n.end));
      const wave = render(notes, { rate, seconds: lead + musicSeconds + tailSeconds, voice: variant.voice });
      const options = J.defaults();
      options.feel = piece.feel;
      options.keys = 'piano';
      const run = listen(J, wave, rate, options, clock);
      const truth = { piece, warp, start: lead, end, levels: piece.levels };
      results.push({ piece: piece.id, variant: variant.id, notes: notes.length, ...scoreRun(run, truth) });
    }
  }
  return {
    about: 'Open Jam recorded-music bench. Measured with the engine files and Node version below; see bench/recorded-music/README.md.',
    node: process.version,
    engine: Object.fromEntries(ENGINE.map(f => [path.basename(f), sha256(fs.readFileSync(f))])),
    cases: results,
    summary: summarize(results, cases.variants),
  };
}

function summarize(results, variants) {
  const out = {};
  const mean = xs => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length * 1000) / 1000 : null);
  const median = xs => (xs.length ? Math.round(medianOf(xs) * 1000) / 1000 : null);
  for (const v of variants) {
    const rows = results.filter(r => r.variant === v.id);
    if (!rows.length) continue;
    const locks = rows.map(r => r.lockSeconds).filter(x => x !== null).sort((a, b) => a - b);
    out[v.id] = {
      pieces: rows.length,
      locked: locks.length,
      medianLockSeconds: median(locks),
      meanOnLevelShare: mean(rows.map(r => r.onLevelShare)),
      meanWithin70Share: mean(rows.map(r => r.within70Share ?? 0)),
      soundsBeforeMusic: rows.reduce((a, r) => a + r.soundsBeforeMusic, 0),
    };
  }
  return out;
}

function differences(a, b, where = '') {
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') {
    return Object.is(a, b) ? [] : [where + ': baseline ' + JSON.stringify(a) + ', now ' + JSON.stringify(b)];
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].flatMap(k => differences(a[k], b[k], where + '/' + k));
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--clock');
  const clock = at >= 0 ? args.splice(at, 2)[1] : undefined;
  if (at >= 0 && !clock) throw new Error('--clock needs a value: PlayerClock or Pulse');
  const [mode, file] = args;
  if (clock && mode) throw new Error('--clock is for exploring; the baseline uses the live PlayerClock');
  const result = runBench({ clock });
  if (mode === '--write') {
    fs.writeFileSync(file, JSON.stringify(result, null, 1) + '\n');
    console.log('wrote ' + file);
  } else if (mode === '--check') {
    const baseline = JSON.parse(fs.readFileSync(file, 'utf8'));
    const node = baseline.node === result.node ? [] : ['Node ' + result.node + ' (the baseline was measured with ' + baseline.node + ')'];
    const diff = differences({ engine: baseline.engine, cases: baseline.cases, summary: baseline.summary },
      { engine: result.engine, cases: result.cases, summary: result.summary });
    if (diff.length) {
      console.error('The bench no longer matches ' + file + ':');
      for (const line of [...node, ...diff.slice(0, 40)]) console.error('  ' + line);
      if (diff.length > 40) console.error('  … and ' + (diff.length - 40) + ' more');
      console.error('If the engine changed on purpose, rerun with --write and commit the new baseline in the same pull request.');
      process.exit(1);
    }
    console.log('bench matches ' + path.basename(file) + ': ' + result.cases.length + ' cases');
  } else {
    console.log(JSON.stringify(result.summary, null, 1));
    for (const r of result.cases) console.log(JSON.stringify(r));
  }
}

module.exports = { runBench, listen, perform, summarize, differences };
