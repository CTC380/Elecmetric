/* Independent verification for Work Hours & Timesheet (Mode 04). Vectors computed with Python (datetime, Fraction, Decimal),
   using its own implementation of the documented rules: unpaid breaks, overnight = +24 h, daily threshold per work date,
   weekly threshold on hours still regular after daily overtime, earnings rounded once to 2 dp. */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../tools/time_engine.js');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'time_work_vectors.json'), 'utf8'));
let fail = 0, n = 0;
function eq(name, got, want) { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { fail++; console.log('FAIL', name, JSON.stringify(got), '!=', JSON.stringify(want)); } }
for (const v of V) {
  const r = E.workHours(v.input);
  if (!r.ok) { fail++; n++; console.log('FAIL', v.name, r.errors); continue; }
  const x = v.expect;
  eq(v.name + ' shift net', r.shifts.map(s => s.net), x.shiftNet);
  eq(v.name + ' overnight', r.shifts.map(s => s.overnight), v.overnight);
  eq(v.name + ' totals', [r.totals.elapsed, r.totals.breaks, r.totals.net, r.totals.regular, r.totals.ot], [x.elapsed, x.breaks, x.net, x.regular, x.ot]);
  eq(v.name + ' decimals', [r.decimalNet.text, r.decimalRegular.text, r.decimalOT.text], [x.decNet, x.decReg, x.decOT]);
  eq(v.name + ' days', r.dated ? r.days.map(d => [d.date, d.net, d.regular, d.ot]) : null, x.days);
  eq(v.name + ' weeks', r.dated ? r.weeks.map(w => [w.start, w.net, w.regular, w.ot]) : null, x.weeks);
  eq(v.name + ' months', r.dated ? r.months.map(m => [m.month, m.net, m.days]) : null, x.months);
  eq(v.name + ' earnings', r.earnings ? [r.earnings.regular, r.earnings.overtime, r.earnings.total] : null, x.earn);
}
const sh = (date, i, o, b) => ({ date, inT: { h: String(i[0]), m: String(i[1]), s: '' }, outT: { h: String(o[0]), m: String(o[1]), s: '' }, breaks: b });
const W = (shifts, extra) => E.workHours(Object.assign({ format: '24', shifts }, extra || {}));
// CEO example: 9 AM to 6 PM, 60 min break, Rs 500/h = 8.00 h, Rs 4,000
let r = E.workHours({ format: '12', rate: '500', shifts: [{ inT: { h: '9', m: '0', ap: 'AM' }, outT: { h: '6', m: '0', ap: 'PM' }, breaks: '60' }] });
eq('CEO example', [r.totals.elapsed, r.totals.breaks, r.totals.net, r.decimalNet.text, r.earnings.total], [32400, 3600, 28800, '8.00', '4000.00']);
eq('multiple breaks 30+15', W([sh('', [9, 0], [17, 0], '30+15')]).totals.breaks, 2700);
eq('breaks with comma', W([sh('', [9, 0], [17, 0], '30, 15')]).totals.breaks, 2700);
eq('night shift 10 PM to 6 AM', W([sh('', [22, 0], [6, 0], '')]).totals.net, 28800);
eq('night shift flag', W([sh('', [22, 0], [6, 0], '')]).shifts[0].overnight, true);
eq('same time = 0 with note', (x => [x.totals.net, x.notes.length])(W([sh('', [9, 0], [9, 0], '')])), [0, 1]);
eq('overnight counts on start date', W([sh('2026-11-30', [22, 0], [6, 0], ''), sh('2026-12-01', [9, 0], [10, 0], '')]).months.map(m => [m.month, m.net]), [['2026-11', 28800], ['2026-12', 3600]]);
eq('daily OT 8h', (x => [x.totals.regular, x.totals.ot])(W([sh('2026-11-02', [8, 0], [19, 0], '60')], { dailyOT: '8' })), [28800, 7200]);
eq('two shifts same day combine for daily OT', (x => [x.totals.regular, x.totals.ot])(W([sh('2026-11-02', [6, 0], [12, 0], ''), sh('2026-11-02', [13, 0], [17, 0], '')], { dailyOT: '8' })), [28800, 7200]);
eq('OT pay 1.5x (8h regular, 2h overtime)', W([sh('2026-11-02', [8, 0], [19, 0], '60')], { dailyOT: '8', rate: '100', mult: '1.5' }).earnings, { regular: '800.00', overtime: '300.00', total: '1100.00' });
eq('week start Sunday vs Monday groups', [W([sh('2026-11-08', [9, 0], [17, 0], ''), sh('2026-11-09', [9, 0], [17, 0], '')], { weekStart: 'monday' }).weeks.length, W([sh('2026-11-08', [9, 0], [17, 0], ''), sh('2026-11-09', [9, 0], [17, 0], '')], { weekStart: 'sunday' }).weeks.length], [2, 1]);
eq('no pyramiding: weekly on regular only', (x => [x.totals.regular, x.totals.ot])(W(['02', '03', '04', '05', '06'].map(d => sh('2026-11-' + d, [8, 0], [19, 0], '60')), { dailyOT: '8', weeklyOT: '38' })), [38 * 3600, 2 * 3600 + 5 * 7200]);
eq('exact earnings rounding .005', W([sh('', [0, 0], [0, 1], '')], { rate: '30', mult: '1' }).earnings.total, '0.50');
eq('rate 4dp', W([sh('', [0, 0], [1, 0], '')], { rate: '1234.5678' }).earnings.total, '1234.57');
eq('no rate -> no earnings', W([sh('', [9, 0], [17, 0], '')]).earnings, null);
// validation
const bad = [
  ['no shifts', []], ['clock 25:00', [sh('', [25, 0], [9, 0], '')]], ['minutes 60', [sh('', [9, 60], [10, 0], '')]],
  ['break longer than shift', [sh('', [9, 0], [10, 0], '90')]], ['bad break text', [sh('', [9, 0], [17, 0], '30m')]], ['negative break', [sh('', [9, 0], [17, 0], '-5')]],
  ['empty break part', [sh('', [9, 0], [17, 0], '30+')]], ['mixed dates', [sh('2026-11-02', [9, 0], [17, 0], ''), sh('', [9, 0], [17, 0], '')]],
  ['bad date', [sh('2026-02-30', [9, 0], [17, 0], '')]], ['blank hour', [{ date: '', inT: { h: '', m: '0' }, outT: { h: '9', m: '0' }, breaks: '' }]],
  ['too many shifts', Array.from({ length: 401 }, () => sh('', [9, 0], [10, 0], ''))],
];
for (const [name, shifts] of bad) { n++; if (W(shifts).ok) { fail++; console.log('FAIL should reject:', name); } }
for (const [name, extra] of [['bad daily OT', { dailyOT: 'abc' }], ['bad rate', { rate: '-5' }], ['rate 5 decimals', { rate: '1.23456' }], ['multiplier 0.5', { mult: '0.5' }], ['multiplier 11', { mult: '11' }], ['weekly OT without dates', { weeklyOT: '40' }]]) {
  n++; if (W([sh('', [9, 0], [17, 0], '')], extra).ok) { fail++; console.log('FAIL should reject:', name); }
}
// CSV
const csv = E.csvWork(W([sh('2026-11-02', [9, 0], [18, 0], '60')], { rate: '500' })).trim().split('\r\n');
eq('csv header', csv[0], 'date,clock_in,clock_out,overnight,elapsed_h_mm_ss,break_h_mm_ss,net_h_mm_ss,net_decimal_hours');
eq('csv row', csv[1], '2026-11-02,09:00:00,18:00:00,no,9:00:00,1:00:00,8:00:00,8.00');
eq('csv total pay', csv[csv.length - 1], 'estimated_total_pay,4000.00');
n++; if (csv.some(l => /^[=+\-@]/.test(l))) { fail++; console.log('FAIL csv line starts with formula char'); }
// inline engine copies must match
const eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'time_engine.js'), 'utf8').trim();
for (const dir of ['add-subtract-time-calculator', 'date-time-calculator', 'work-hours-calculator']) {
  const page = path.join(__dirname, '..', 'calculators', dir, 'index.html');
  if (!fs.existsSync(page)) continue;
  const m = /\/\*ENGINE-START\*\/([\s\S]*?)\/\*ENGINE-END\*\//.exec(fs.readFileSync(page, 'utf8'));
  n++; if (!m || m[1].trim() !== eng) { fail++; console.log('FAIL inline engine differs in', dir); }
}
console.log(n + ' checks, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
