'use strict';
/* Tests for the recorded-music bench: run with
   node --test bench/recorded-music/test/bench.test.cjs */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { parseMidi } = require('../lib/midi.cjs');
const { render } = require('../lib/synth.cjs');
const { makeWarp, grid, scoreRun, medianOf } = require('../lib/score.cjs');
const { differences } = require('../bench.cjs');

const HERE = path.join(__dirname, '..');
const cases = JSON.parse(fs.readFileSync(path.join(HERE, 'cases.json'), 'utf8'));

test('reads a hand-built MIDI file, running status included', () => {
  const track = [
    0x00, 0xff, 0x51, 0x03, 0x09, 0x27, 0xc0, // 600,000 µs a quarter: 100 BPM
    0x00, 0xff, 0x58, 0x04, 0x03, 0x02, 0x18, 0x08, // 3/4
    0x00, 0x90, 0x3c, 0x64, // C4 on
    0x00, 0x40, 0x50, // E4 on, running status
    0x60, 0x3c, 0x00, // 96 ticks later: C4 off (note-on, velocity 0)
    0x00, 0x80, 0x40, 0x00, // E4 off
    0x00, 0xff, 0x2f, 0x00,
  ];
  const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96];
  const body = [0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, track.length, ...track];
  const m = parseMidi(Uint8Array.from([...head, ...body]));
  assert.deepEqual(m.meters.map(x => [x.num, x.den]), [[3, 4]]);
  assert.deepEqual(m.notes.map(n => [n.key, n.vel, n.start, n.end]), [[60, 100, 0, 0.6], [64, 80, 0, 0.6]]);
});

test('rejects data that is not a MIDI file, or is cut off', () => {
  assert.throws(() => parseMidi(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])), /MThd/);
  const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96];
  const file = track => Uint8Array.from([...head, 0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, track.length, ...track]);
  assert.throws(() => parseMidi(file([0x00, 0x90, 0x3c])), /cut off/); // a note-on missing its velocity
  assert.throws(() => parseMidi(file([0x00, 0xff, 0x01, 0x05, 0x41])), /meta event/); // text longer than the track
  assert.throws(() => parseMidi(file([0x00, 0x3c, 0x40])), /no status/);
});

test('the median of an even list is the mean of its two middle values', () => {
  assert.equal(medianOf([1, 2, 3]), 2);
  assert.equal(medianOf([1.282, 1.794, 1.847, 1.927, 2.252, 2.37, 3.98, 4.908]), (1.927 + 2.252) / 2);
});

test('the score files match their pinned SHA-256 and an independent reader', () => {
  // Note counts and lengths from the Python mido 1.3.3 reader, run once.
  const mido = {
    '1-allemanda': [536, 194.53], '2-double': [380, 75.79], '3-corrente': [476, 110.54],
    '4-double-presto': [955, 132.11], '5-sarabande': [268, 108.0], '6-double': [299, 65.57],
    '7-tempo-di-borea': [533, 116.57], '8-double': [554, 101.81],
  };
  for (const piece of cases.pieces) {
    const bytes = fs.readFileSync(path.join(HERE, piece.file));
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), piece.sha256, piece.file);
    const m = parseMidi(bytes);
    assert.equal(m.unclosed, 0, piece.id);
    assert.equal(m.notes.length, mido[piece.id][0], piece.id);
    assert.equal(Math.round(Math.max(...m.notes.map(n => n.end)) * 100) / 100, mido[piece.id][1], piece.id);
    assert.equal(Math.round(6e7 / m.tempos[0].usPerQuarter), piece.quarterBpm, piece.id);
    assert.equal(m.meters[0].num + '/' + m.meters[0].den, piece.meter, piece.id);
  }
});

test('the rubato warp is smooth, invertible and keeps its average pace', () => {
  const w = makeWarp('rubato', 120);
  for (const s of [0, 3.3, 10, 47.25, 99]) assert.ok(Math.abs(w.scoreAt(w.tau(s)) - s) < 1e-6, String(s));
  for (let s = 0; s < 100; s += 0.5) assert.ok(w.tau(s + 0.5) > w.tau(s));
  assert.ok(Math.abs(w.tau(100) - 100) < 0.5); // ten whole cycles come out close to even
  const steady = makeWarp('steady', 10);
  assert.equal(steady.tau(4.2), 4.2);
});

test('the voices are deterministic, silent outside their notes, and the bow starts softly', () => {
  const notes = [{ key: 69, vel: 100, start: 0.5, end: 1.5 }];
  const a = render(notes, { rate: 48000, seconds: 2, voice: 'bowed' });
  const b = render(notes, { rate: 48000, seconds: 2, voice: 'bowed' });
  assert.deepEqual(a, b);
  assert.ok(a.subarray(0, 24000).every(x => x === 0));
  const peak = (w, from, to) => Math.max(...Array.from(w.subarray(from, to), Math.abs));
  const at = ms => Math.round((0.5 + ms / 1000) * 48000);
  const bowed = peak(a, at(0), at(5)) / peak(a, at(100), at(110));
  const plucked = render(notes, { rate: 48000, seconds: 2, voice: 'plucked' });
  const pluck = peak(plucked, at(2), at(7)) / peak(plucked, at(100), at(110));
  assert.ok(bowed < 0.2, 'bowed attack ratio ' + bowed);
  assert.ok(pluck > 1, 'plucked attack ratio ' + pluck);
});

/* A tracker that is right every frame must score perfectly, and the same
   tracker half a beat late, or 10% fast, must not: the scoring can fail. */
function fakeRun(truth, level, { shift = 0, scale = 1 } = {}) {
  const frames = [], steps = [];
  const beat = t => level.quarters * 60 / truth.piece.quarterBpm * truth.warp.stretch(t - truth.start);
  for (let t = 0; t < truth.end + 2; t += 0.016) frames.push({ t, p: t >= truth.start ? beat(t) * scale : 0 });
  for (const t of grid(level, truth.piece, truth.warp, truth.start, truth.end)) {
    steps.push({ time: t + shift * beat(t), p: beat(t) * scale, off: 0, sounding: true });
  }
  return { frames, steps, locks: [truth.start] };
}

test('scoring: a perfect tracker scores perfectly, under steady tempo and rubato', () => {
  const piece = cases.pieces.find(p => p.id === '7-tempo-di-borea');
  for (const tempo of ['steady', 'rubato']) {
    const truth = { piece, warp: makeWarp(tempo, 80), start: 2, end: 62, levels: piece.levels };
    const r = scoreRun(fakeRun(truth, piece.levels[1]), truth);
    assert.ok(r.onLevelShare > 0.99, tempo + ' ' + r.onLevelShare);
    assert.equal(r.level, 'quarter');
    assert.ok(r.medianMs < 0.5, tempo + ' ' + r.medianMs);
    assert.equal(r.within70Share, 1);
    assert.equal(r.offTempoBeats, 0);
  }
});

test('scoring: half a beat late, or 10% fast, fails', () => {
  const piece = cases.pieces.find(p => p.id === '7-tempo-di-borea');
  const truth = { piece, warp: makeWarp('steady', 80), start: 2, end: 62, levels: piece.levels };
  const late = scoreRun(fakeRun(truth, piece.levels[1], { shift: 0.5 }), truth);
  assert.ok(late.medianMs > 200, String(late.medianMs));
  assert.equal(late.within70Share, 0);
  const fast = scoreRun(fakeRun(truth, piece.levels[1], { scale: 1 / 1.1 }), truth);
  assert.equal(fast.onLevelShare, 0);
  assert.equal(fast.offTempoBeats, fast.beats);
});

test('scoring: the pickup sets where the bar lines fall', () => {
  const piece = cases.pieces.find(p => p.id === '8-double'); // a dotted-quarter pickup
  const half = piece.levels[0];
  const g = grid(half, piece, makeWarp('steady', 20), 0, 5);
  assert.ok(Math.abs(g[0] - 0.5625) < 1e-9, String(g[0])); // 1.5 quarters at 160 BPM, less one half
  assert.ok(Math.abs(g[1] - g[0] - 0.75) < 1e-9);
});

test('the baseline check reports changed numbers', () => {
  assert.deepEqual(differences({ a: 1, b: [1, 2] }, { a: 1, b: [1, 2] }), []);
  assert.equal(differences({ a: 1, b: [1, 2] }, { a: 1, b: [1, 3] }).length, 1);
  assert.equal(differences({ a: null }, { a: 0 }).length, 1);
});
