/* Independent verification for Time Expression (Mode 07). Vectors are built in Python from a known structure (so the expected value
   is known by construction, using Fraction arithmetic) and then written out with random spacing, unit aliases, case, minus signs
   and clock-style durations. The JS parser must recover the same value, running totals and rounding. */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../tools/time_engine.js');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'time_expr_vectors.json'), 'utf8'));
let fail = 0, n = 0;
function eq(name, got, want) { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { fail++; console.log('FAIL', name, JSON.stringify(got), '!=', JSON.stringify(want)); } }
V.forEach((v, i) => {
  const r = E.evalExpression(v.expr, { secDp: v.sd, dp: v.dp });
  if (!r.ok) { fail++; n++; console.log('FAIL', i, JSON.stringify(v.expr), r.errors); return; }
  const x = v.expect;
  eq('vec ' + i + ' ' + JSON.stringify(v.expr), [r.secDp, r.total.hms, r.total.totalSecondsText, r.decimalHours.fixed, r.total.exact], [x.secDp, x.total, x.totalSeconds, x.decimalHours, x.exact]);
  eq('vec ' + i + ' steps', r.steps.map(s => ({ op: s.op, value: s.value.hms, running: s.running.hms })), x.steps);
});
const T = (e, o) => { const r = E.evalExpression(e, o); return r.ok ? r : null; };
const hms = (e, o) => { const r = T(e, o); return r ? r.total.hms : 'ERR'; };
// CEO note examples
eq('2h 30m + 1h 45m - 15m', hms('2h 30m + 1h 45m - 15m'), '4:00:00');
eq('1d 5h + 3h 30m', [hms('1d 5h + 3h 30m'), T('1d 5h + 3h 30m').total.days, T('1d 5h + 3h 30m').total.hoursInDay, T('1d 5h + 3h 30m').total.minutes], ['32:30:00', '1', 8, 30]);
eq('8h 45m - 1h 15m', hms('8h 45m - 1h 15m'), '7:30:00');
eq('3600s + 90m', hms('3600s + 90m'), '2:30:00');
eq('1d 2h 3m 4s + 4h 5s - 2030s', hms('1d 2h 3m 4s + 4h 5s - 2030s'), '29:29:19');
eq('compact 2h30m-15m', hms('2h30m-15m'), '2:15:00');
eq('long unit words', hms('2 hours 30 minutes + 45 seconds'), '2:30:45');
eq('upper case', hms('2H 30M'), '2:30:00');
eq('leading minus', [hms('-2h + 1h'), T('-2h + 1h').total.neg], ['-1:00:00', true]);
eq('negative result', hms('5h - 8h'), '-3:00:00');
eq('subtract operand group', hms('5h - 2h 30m'), '2:30:00');
eq('unicode minus', hms('5h \u2212 1h'), '4:00:00');
eq('en dash minus', hms('5h \u2013 1h'), '4:00:00');
eq('clock style', hms('8:45 - 1:15'), '7:30:00');
eq('clock H:MM:SS', hms('1:02:03 + 0:00:57'), '1:03:00');
eq('decimal hours operand', hms('1.5h + 0.25h'), '1:45:00');
eq('.5 form', hms('.5h'), '0:30:00');
eq('zero total no sign', [hms('1h - 1h'), T('1h - 1h').total.neg], ['0:00:00', false]);
eq('fractional seconds shown', hms('0.001h'), '0:00:03.6');
eq('rounding disclosed', [T('0.3333h', { secDp: 0 }).total.hms, T('0.3333h', { secDp: 0 }).total.exact], ['0:20:00', false]);
eq('days + hours form', (r => [r.total.days, r.total.hoursInDay])(T('48h + 24h')), ['3', 0]);
eq('decimal hours of 2h30', T('2h 30m').decimalHours.trimmed, '2.5');
eq('step count', T('1h + 2h - 3h + 4h').steps.length, 4);
eq('running totals', T('1h + 2h - 4h').steps.map(s => s.running.hms), ['1:00:00', '3:00:00', '-1:00:00']);
eq('step texts', T('2h 30m + 1h 45m - 15m').steps.map(s => s.text), ['2h 30m', '1h 45m', '15m']);
eq('whitespace tolerant', hms('   2h   +   30m   '), '2:30:00');
eq('tabs and newline', hms('2h\t+\n30m'), '2:30:00');
eq('large exact', hms('999999999999h + 1s').slice(0, 13), '999999999999:');
eq('exact scaledText', T('1.5h + 0.25h').totalSeconds, '6300');
// invalid expressions must be rejected with a useful message and a position
const bad = ['', '   ', '+', '-', '5', '5 + 3h', '2h +', '2h -', '+ 2h +', '2h ++ 3h', '2h + - 3h', '2h * 3', '2h / 2', '2 x 3h', '(2h)', '2h)', '2x', '2h 3h', 'h', '2ms', '2 months', '2hm', '0:75', '0:60', '1:30:75', '1:2', '2:30 + ', '2:30 1h', '2,5h', '2h, 30m', '1e3s', '2.h', '1.1234567h', '9999999999999h', '2h 30', '2h 30 + 1h', '-', '2h + 3h ?', '2h & 3h', '\u00d72h', '2h\u00f72', '5h = 2h', '2h + $5'];
for (const b of bad) { n++; const r = E.evalExpression(b); if (r.ok || !r.errors.length || typeof r.pos !== 'number') { fail++; console.log('FAIL should reject:', JSON.stringify(b), r.ok ? r.total.hms : ''); } }
eq('error position points at operator problem', E.evalExpression('2h ++ 3h').pos, 4);
eq('error position unknown unit', E.evalExpression('2h + 3foo').pos, 6);
eq('too long', E.evalExpression('1s+'.repeat(700)).ok, false);
eq('201 operands rejected', E.evalExpression(Array(201).fill('1s').join('+')).ok, false);
eq('200 operands accepted', E.evalExpression(Array(200).fill('1s').join('+')).total.hms, '0:03:20');
eq('injection text is just an error', E.evalExpression('alert(1)').ok, false);
eq('proto key unit rejected', E.evalExpression('2constructor').ok, false);
eq('__proto__ unit rejected', E.evalExpression('2 __proto__').ok, false);
eq('toString unit rejected', E.evalExpression('2 toString').ok, false);
eq('bad secDp', E.evalExpression('1h', { secDp: 5 }).ok, false);
eq('bad dp', E.evalExpression('1h', { dp: 11 }).ok, false);
// CSV
const csv = E.csvExpression(T('2h 30m + 1h 45m - 15m')).trim().split('\r\n');
eq('csv header', csv[0], 'step,operation,duration,signed_seconds,running_total_seconds,running_total_h_mm_ss');
eq('csv row 3', csv[3], '3,subtract,"15m",-900,14400,4:00:00');
eq('csv total', csv[4], 'total,,,,14400,4:00:00');
n++; if (csv.slice(1).some(l => /^[=+\-@]/.test(l))) { fail++; console.log('FAIL csv line starts with formula character'); }
// inline engine copies must match
const eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'time_engine.js'), 'utf8').trim();
for (const dir of ['add-subtract-time-calculator', 'date-time-calculator', 'work-hours-calculator', 'time-expression-calculator']) {
  const page = path.join(__dirname, '..', 'calculators', dir, 'index.html');
  if (!fs.existsSync(page)) continue;
  const m = /\/\*ENGINE-START\*\/([\s\S]*?)\/\*ENGINE-END\*\//.exec(fs.readFileSync(page, 'utf8'));
  n++; if (!m || m[1].trim() !== eng) { fail++; console.log('FAIL inline engine differs in', dir); }
}
console.log(n + ' checks, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
