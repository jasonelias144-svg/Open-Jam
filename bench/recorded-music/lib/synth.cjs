'use strict';
/* A deterministic, violin-like voice for the bench.

   A bowed string vibrates close to a sawtooth, so each note is a band-limited
   sawtooth (PolyBLEP) through a gentle body filter, with vibrato and a little
   bow noise. The attack is the setting that matters for a beat tracker: a bow
   starts a note softly, over tens of milliseconds, where a plucked string or a
   piano starts it at once.

   This is a stand-in for a violin, not a model of one. Real recordings add a
   room, a microphone, phrasing and a player's timing; see the README. */

const VOICES = {
  // Each voice: attack seconds, whether it decays like a plucked string,
  // vibrato depth (fraction of pitch) and bow-noise level.
  bowed: { attack: 0.06, pluck: false, vibrato: 0.003, noise: 0.04 },
  firm: { attack: 0.012, pluck: false, vibrato: 0.003, noise: 0.04 },
  plucked: { attack: 0.002, pluck: true, vibrato: 0, noise: 0 },
};

function render(notes, { rate, seconds, voice, seed = 1 }) {
  const v = VOICES[voice];
  if (!v) throw new Error('unknown voice ' + voice);
  const out = new Float32Array(Math.ceil(seconds * rate));
  const body = 1 - Math.exp(-2 * Math.PI * 3500 / rate); // one-pole low-pass near 3.5 kHz
  const release = v.pluck ? 0.08 : 0.05;
  let state = seed >>> 0;
  const noise = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 31 - 1;
  };
  for (const n of notes) {
    const f = 440 * 2 ** ((n.key - 69) / 12), level = 0.18 * n.vel / 127;
    const length = n.end - n.start;
    const first = Math.max(0, Math.round(n.start * rate));
    const last = Math.min(out.length, Math.round((n.end + release) * rate));
    let phase = 0, lp = 0;
    for (let s = first; s < last; s++) {
      const t = s / rate - n.start;
      let env = t < v.attack ? 0.5 - 0.5 * Math.cos(Math.PI * t / v.attack) : 1;
      if (v.pluck) env *= Math.exp(-t / 0.4);
      if (t > length) env *= Math.max(0, 1 - (t - length) / release);
      const depth = v.vibrato * Math.min(1, Math.max(0, (t - 0.12) / 0.2));
      const dt = f * (1 + depth * Math.sin(2 * Math.PI * 5.5 * t)) / rate;
      phase += dt;
      if (phase >= 1) phase -= 1;
      let y = 2 * phase - 1;
      if (phase < dt) { const x = phase / dt; y -= x + x - x * x - 1; }
      else if (phase > 1 - dt) { const x = (phase - 1) / dt; y -= x * x + x + x + 1; }
      if (v.noise) y += v.noise * noise();
      lp += body * (y - lp);
      out[s] += level * env * lp;
    }
  }
  return out;
}

module.exports = { render, VOICES };
