/* Independent verification for Add / Subtract Time (Mode 02). Vectors computed with Python integers/Decimal. */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../tools/time_engine.js');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'time_arith_vectors.json'), 'utf8'));
let fail = 0, n = 0;
function eq(name, got, want) { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { fail++; console.log('FAIL', name, JSON.stringify(got), '!=', JSON.stringify(want)); } }
for (const v of V) {
  const r = E.sumDurations(v.rows, 4);
  if (!r.ok) { fail++; n++; console.log('FAIL', v.name, r.errors); continue; }
  eq(v.name + ' total', r.totalSeconds, v.total);
  eq(v.name + ' running', r.rows.map(x => x.running), v.running);
  eq(v.name + ' dec hours', r.decimalHours, v.decHours4);
  eq(v.name + ' h:mm:ss', E.hmsText(r.totalSeconds), v.hms);
}
const R = (rows) => E.sumDurations(rows, 4);
// never wraps at 24 h
eq('30 hours stays 30 hours', E.hmsText(R([{ op: 'add', h: 30 }]).totalSeconds), '30:00:00');
eq('48h+24h = 72h', R([{ op: 'add', h: 48 }, { op: 'add', h: 24 }]).hoursOnly.hours, 72);
eq('1d 5h + 3h days form', (({ days, hours }) => [days, hours])(R([{ op: 'add', d: 1, h: 5 }, { op: 'add', h: 3 }]).parts), [1, 8]);
eq('negative sign', R([{ op: 'add', h: 10 }, { op: 'subtract', h: 12 }]).parts.sign, -1);
// validation
const bad = [
  ['minutes 60', [{ op: 'add', m: '60' }]], ['seconds 60', [{ op: 'add', s: '60' }]], ['negative hours', [{ op: 'add', h: '-1' }]],
  ['decimal hours', [{ op: 'add', h: '1.5' }]], ['text', [{ op: 'add', h: 'abc' }]], ['too many days', [{ op: 'add', d: '1000000' }]],
  ['too many hours', [{ op: 'add', h: '1000000000' }]], ['no rows', []], ['exponent', [{ op: 'add', h: '1e3' }]], ['too many rows', Array.from({ length: 1001 }, () => ({ op: 'add', h: 1 }))],
];
for (const [name, rows] of bad) { n++; if (R(rows).ok) { fail++; console.log('FAIL should reject:', name); } }
// blank = 0
eq('blank row = 0', R([{ op: 'add', h: '', m: '', s: '', d: '' }, { op: 'add', h: '2' }]).totalSeconds, 7200);
eq('whitespace = 0', R([{ op: 'add', h: '  ' }]).totalSeconds, 0);
eq('rounding flag', R([{ op: 'add', m: 20 }]).decimalHoursExact, false);
// CSV
const csv = E.csvDurations(R([{ op: 'add', d: 1, h: 5 }, { op: 'subtract', m: 30 }]));
const lines = csv.trim().split('\r\n');
eq('csv header', lines[0], 'row,operation,days,hours,minutes,seconds,signed_seconds,running_total_seconds,running_total_h_mm_ss');
eq('csv row2', lines[2], '2,subtract,0,0,30,0,-1800,102600,28:30:00');
n++; if (/^[=+\-@]/m.test(lines.slice(1, -2).map(l => l.split(',')[1]).join('\n'))) { fail++; console.log('FAIL csv operation cell starts with formula character'); }
// inline engine copy in each page must equal tools/time_engine.js
const eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'time_engine.js'), 'utf8').trim();
for (const dir of ['add-subtract-time-calculator']) {
  const page = path.join(__dirname, '..', 'calculators', dir, 'index.html');
  if (!fs.existsSync(page)) continue;
  const m = /\/\*ENGINE-START\*\/([\s\S]*?)\/\*ENGINE-END\*\//.exec(fs.readFileSync(page, 'utf8'));
  n++; if (!m || m[1].trim() !== eng) { fail++; console.log('FAIL inline engine differs in', dir); }
}
console.log(n + ' checks, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
