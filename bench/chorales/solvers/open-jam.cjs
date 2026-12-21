'use strict';
/* Runs Open Jam's harmonizer (prototype/web/dist/harmony.js) on masked tasks.
   It runs in its own process and reads only the tasks on stdin: no lesson,
   no reference, no file name. Writes one answer per task to stdout. */
const path = require('node:path');
const H = require(path.join(__dirname, '..', '..', '..', 'prototype', 'web', 'dist', 'harmony.js'));
const tasks = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(tasks.map(t => {
  try { return H.harmonize(t); } catch (e) { return { error: String(e.message || e) }; }
})));
