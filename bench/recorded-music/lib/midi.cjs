'use strict';
/* A small, dependency-free reader for Standard MIDI Files (formats 0 and 1).
   It returns every note with its start and end in ticks and in seconds, the
   tempo map and the time signatures. It reads nothing else. */

function readVar(b, i) {
  let v = 0, c;
  do {
    if (i >= b.length) throw new Error('MIDI: variable-length number runs past the end');
    c = b[i++];
    v = v * 128 + (c & 127);
  } while (c & 128);
  return [v, i];
}

function parseMidi(input) {
  const b = input instanceof Uint8Array ? input : new Uint8Array(input);
  const tag = i => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
  const u32 = i => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  const u16 = i => (b[i] << 8) | b[i + 1];
  if (b.length < 14 || tag(0) !== 'MThd') throw new Error('MIDI: no MThd header');
  const format = u16(8), tracks = u16(10), division = u16(12);
  if (division & 0x8000) throw new Error('MIDI: SMPTE time division is not supported');
  const tempos = [], meters = [], notes = [];
  let i = 8 + u32(4), endTick = 0, unclosed = 0;
  for (let t = 0; t < tracks; t++) {
    if (tag(i) !== 'MTrk') throw new Error('MIDI: track ' + t + ' has no MTrk header');
    const end = i + 8 + u32(i + 4);
    if (end > b.length) throw new Error('MIDI: track ' + t + ' runs past the end');
    i += 8;
    let tick = 0, status = 0;
    const open = new Map();
    while (i < end) {
      let delta;
      [delta, i] = readVar(b, i);
      tick += delta;
      let s = b[i];
      if (s & 0x80) i++;
      else if (status) s = status; // running status: this byte is data
      else throw new Error('MIDI: data byte with no status at byte ' + i);
      if (s === 0xff) {
        status = 0; // meta events cancel running status
        const type = b[i++];
        let n;
        [n, i] = readVar(b, i);
        if (i + n > end) throw new Error('MIDI: a meta event runs past the end of track ' + t);
        const d = b.subarray(i, i + n);
        i += n;
        if (type === 0x51 && n === 3) tempos.push({ tick, usPerQuarter: (d[0] << 16) | (d[1] << 8) | d[2] });
        else if (type === 0x58 && n >= 2) meters.push({ tick, num: d[0], den: 2 ** d[1] });
        else if (type === 0x2f) break;
        continue;
      }
      if (s === 0xf0 || s === 0xf7) {
        status = 0;
        let n;
        [n, i] = readVar(b, i);
        if (i + n > end) throw new Error('MIDI: a system-exclusive event runs past the end of track ' + t);
        i += n;
        continue;
      }
      if (s > 0xf0) throw new Error('MIDI: system message 0x' + s.toString(16) + ' in a file');
      status = s;
      const kind = s & 0xf0, ch = s & 15;
      if (i + (kind === 0xc0 || kind === 0xd0 ? 1 : 2) > end) throw new Error('MIDI: a message is cut off at the end of track ' + t);
      if (kind === 0xc0 || kind === 0xd0) { i += 1; continue; }
      const key = b[i], vel = b[i + 1];
      i += 2;
      const slot = ch * 128 + key;
      if (kind === 0x90 && vel > 0) {
        if (!open.has(slot)) open.set(slot, []);
        open.get(slot).push({ tick, key, vel, ch, track: t });
      } else if (kind === 0x80 || kind === 0x90) {
        const waiting = open.get(slot);
        if (waiting && waiting.length) {
          const note = waiting.shift();
          note.endTick = tick;
          notes.push(note);
        }
      }
    }
    for (const waiting of open.values()) unclosed += waiting.length;
    endTick = Math.max(endTick, tick);
    i = end;
  }
  tempos.sort((a, c) => a.tick - c.tick);
  if (!tempos.length || tempos[0].tick > 0) tempos.unshift({ tick: 0, usPerQuarter: 500000 });
  // Seconds at the start of each tempo segment.
  let seconds = 0;
  for (let k = 0; k < tempos.length; k++) {
    if (k) seconds += (tempos[k].tick - tempos[k - 1].tick) * tempos[k - 1].usPerQuarter / 1e6 / division;
    tempos[k].seconds = seconds;
  }
  const at = tick => {
    let k = tempos.length - 1;
    while (k > 0 && tempos[k].tick > tick) k--;
    return tempos[k].seconds + (tick - tempos[k].tick) * tempos[k].usPerQuarter / 1e6 / division;
  };
  notes.sort((a, c) => a.tick - c.tick || a.key - c.key);
  for (const n of notes) { n.start = at(n.tick); n.end = at(n.endTick); }
  meters.sort((a, c) => a.tick - c.tick);
  return { format, division, tempos, meters, notes, unclosed, endTick, seconds: at };
}

module.exports = { parseMidi };
