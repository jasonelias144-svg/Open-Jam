'use strict';
/* An unrelated, deliberately simple harmonizer, written for this bench.

   For each beat it picks a diatonic triad that contains every given note,
   preferring I, V, IV, vi, ii, iii and vii in that order, then voices the
   open parts with the nearest chord tones to where they were, inside their
   ranges and in order (S over A over T over B). It knows nothing of
   parallels, doubling or cadences: it is a floor to compare with, not a
   rival. */
const ORDER = [0, 4, 3, 5, 1, 2, 6]; // scale degrees, by preference
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 11]; // harmonic minor
const RANGE = { S: [60, 79], A: [55, 74], T: [48, 67], B: [40, 62] };
const pc = n => ((n % 12) + 12) % 12;
function triads(key) {
  const scale = (key.mode === 'minor' ? MINOR : MAJOR).map(d => pc(key.tonic + d));
  return ORDER.map(deg => [scale[deg], scale[(deg + 2) % 7], scale[(deg + 4) % 7]]);
}
function nearest(target, pcs, lo, hi, below, above) {
  let best = null;
  for (let n = lo; n <= hi; n++) {
    if (!pcs.includes(pc(n)) || n > above || n < below) continue;
    if (best === null || Math.abs(n - target) < Math.abs(best - target)) best = n;
  }
  return best;
}
function solve(t) {
  const V = ['S', 'A', 'T', 'B'], n = t.voices.S.length, chords = triads(t.key);
  const out = Object.fromEntries(V.map(v => [v, t.voices[v].slice()]));
  const last = { S: 70, A: 64, T: 57, B: 48 };
  for (let i = 0; i < n; i++) {
    const given = V.map(v => t.voices[v][i]).filter(x => x !== null).map(pc);
    const chord = chords.find(c => given.every(g => c.includes(g))) || chords[0];
    // Bass first (root when open), then the upper open voices from the top down.
    for (const v of ['B', 'S', 'A', 'T']) {
      if (out[v][i] !== null) { last[v] = out[v][i]; continue; }
      const k = V.indexOf(v);
      const above = k > 0 && out[V[k - 1]][i] !== null ? out[V[k - 1]][i] : 127;
      const below = k < 3 && out[V[k + 1]][i] !== null ? out[V[k + 1]][i] : 0;
      const pcs = v === 'B' ? [chord[0]] : chord;
      let n2 = nearest(last[v], pcs, RANGE[v][0], RANGE[v][1], below, above);
      if (n2 === null) n2 = nearest(last[v], chord, RANGE[v][0] - 5, RANGE[v][1] + 5, 0, 127);
      out[v][i] = n2;
      last[v] = n2;
    }
  }
  return out;
}
const tasks = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(tasks.map(t => { try { return solve(t); } catch (e) { return { error: String(e.message || e) }; } })));
