'use strict';
/* Control: every open voice holds one pitch, the middle of its range, for the
   whole phrase. A checker that can't tell this from real part-writing is
   measuring nothing. */
const MIDDLE = { S: 70, A: 64, T: 57, B: 50 };
const tasks = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(tasks.map(t => Object.fromEntries(
  ['S', 'A', 'T', 'B'].map(v => [v, t.voices[v].map(x => (x === null ? MIDDLE[v] : x))])))));
