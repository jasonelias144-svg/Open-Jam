'use strict';
/* Truth and scoring for the bench.

   The truth comes from the score: every beat's position is known exactly,
   because the audio is rendered from the notes. The tracker never sees it;
   only the scoring below does. */

const TEMPO_TOLERANCE = 0.04; // a tempo within 4% of a metrical level counts
const PHASE_WINDOW = 0.07; // a beat within 70 ms of the true beat counts

/* Performance time. "steady" plays the score as written. "rubato" speeds up
   and slows down smoothly, by up to 8% either way, over a 10-second cycle:
   r(s) is the tempo factor at score time s, and tau(s) = integral of 1/r. */
function makeWarp(kind, scoreSeconds) {
  if (kind === 'steady') return { tau: s => s, scoreAt: t => t, stretch: () => 1 };
  if (kind !== 'rubato') throw new Error('unknown tempo shape ' + kind);
  const depth = 0.08, cycle = 10, h = 0.001;
  const r = s => 1 + depth * Math.sin(2 * Math.PI * s / cycle);
  const n = Math.ceil(scoreSeconds / h) + 2, table = new Float64Array(n);
  for (let k = 1; k < n; k++) table[k] = table[k - 1] + h * 0.5 * (1 / r((k - 1) * h) + 1 / r(k * h));
  const tau = s => {
    const x = Math.min(Math.max(s / h, 0), n - 1.000001), k = Math.floor(x);
    return table[k] + (x - k) * (table[k + 1] - table[k]);
  };
  const scoreAt = t => {
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (table[mid] <= t) lo = mid; else hi = mid; }
    return (lo + (t - table[lo]) / (table[hi] - table[lo])) * h;
  };
  return { tau, scoreAt, stretch: t => 1 / r(scoreAt(t)) };
}

/* The beat grid at one metrical level, in performance seconds. A level is a
   length in quarter notes; the grid is aligned to the bar lines, which start
   after the pickup. */
function grid(level, piece, warp, lead, until) {
  const q = 60 / piece.quarterBpm, step = level.quarters * q, offset = piece.pickupQuarters * q;
  const out = [];
  for (let k = Math.ceil(-offset / step); ; k++) {
    const s = offset + k * step, t = lead + warp.tau(s);
    if (t > until) break;
    out.push(t);
  }
  return out;
}

function nearest(sorted, t) {
  let lo = 0, hi = sorted.length - 1;
  if (hi < 0) return Infinity;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (sorted[mid] <= t) lo = mid; else hi = mid; }
  return Math.min(Math.abs(sorted[lo] - t), Math.abs(sorted[hi] - t));
}

/* Which metrical level a beat period matches at time t, if any. */
function levelOf(period, t, truth) {
  let best = null, bestErr = Infinity;
  for (const level of truth.levels) {
    const expected = level.quarters * 60 / truth.piece.quarterBpm * truth.warp.stretch(t - truth.start);
    const err = Math.abs(Math.log(period / expected));
    if (err < bestErr) { best = level; bestErr = err; }
  }
  return bestErr <= Math.log(1 + TEMPO_TOLERANCE) ? best : null;
}

const round = x => (x === null || !Number.isFinite(x) ? null : Math.round(x * 1000) / 1000);
/* The middle value of a sorted list, or the mean of the two middle values. */
const medianOf = sorted => {
  const n = sorted.length, k = n >> 1;
  return n % 2 ? sorted[k] : (sorted[k - 1] + sorted[k]) / 2;
};
const quantile = (sorted, q) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : null);

/* Score one run. `run` holds the tracker's frames ({t, p}, every 16 ms),
   the band's steps ({time, p, off, sounding}) and the lock times. */
function scoreRun(run, truth) {
  const { start, end } = truth;
  const inMusic = run.frames.filter(f => f.t >= start && f.t <= end);
  const tracked = inMusic.filter(f => f.p > 0);
  const counts = {};
  let matched = 0;
  for (const f of tracked) {
    const level = levelOf(f.p, f.t, truth);
    if (level) { matched++; counts[level.name] = (counts[level.name] || 0) + 1; }
  }
  const bpms = tracked.map(f => 60 / f.p).sort((a, c) => a - c);
  const top = Object.entries(counts).sort((a, c) => c[1] - a[1] || (a[0] < c[0] ? -1 : 1))[0];
  const grids = Object.fromEntries(truth.levels.map(l => [l.name, grid(l, truth.piece, truth.warp, start, end + 1)]));
  const beats = run.steps.filter(m => !m.off && m.sounding && m.time >= start && m.time <= end);
  const distances = [];
  let offTempo = 0;
  for (const m of beats) {
    const level = levelOf(m.p, m.time, truth);
    if (level) distances.push(nearest(grids[level.name], m.time));
    else offTempo++;
  }
  distances.sort((a, c) => a - c);
  const lock = run.locks.find(t => t >= start);
  const sounding = run.steps.filter(m => m.sounding);
  const lastSound = sounding.length ? sounding[sounding.length - 1].time : null;
  return {
    lockSeconds: lock === undefined ? null : round(lock - start),
    starts: run.locks.filter(t => t >= start && t <= end).length,
    trackedShare: round(tracked.length / inMusic.length),
    onLevelShare: round(matched / inMusic.length),
    level: top ? top[0] : null,
    medianBpm: round(bpms.length ? medianOf(bpms) : null),
    beats: beats.length,
    offTempoBeats: offTempo,
    medianMs: round(distances.length ? medianOf(distances) * 1000 : null),
    p90Ms: round(distances.length ? quantile(distances, 0.9) * 1000 : null),
    within70Share: round(beats.length ? distances.filter(d => d <= PHASE_WINDOW).length / beats.length : null),
    soundsBeforeMusic: sounding.filter(m => m.time < start).length,
    playsOnSeconds: lastSound === null ? null : round(Math.max(0, lastSound - end)),
  };
}

module.exports = { makeWarp, grid, nearest, levelOf, scoreRun, medianOf, TEMPO_TOLERANCE, PHASE_WINDOW };
