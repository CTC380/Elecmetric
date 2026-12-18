/* Independent verification for Decimal Hours & Converter (Mode 05). Vectors computed with Python Fraction/Decimal (exact, round half up). */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../tools/time_engine.js');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'time_decimal_vectors.json'), 'utf8'));
let fail = 0, n = 0;
function eq(name, got, want) { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { fail++; console.log('FAIL', name, JSON.stringify(got), '!=', JSON.stringify(want)); } }
V.time.forEach((v, i) => {
  const r = E.timeToDecimal(v.input);
  if (!r.ok) { fail++; n++; console.log('FAIL time', i, r.errors); return; }
  const x = v.expect;
  eq('time ' + i, [r.totalSeconds, r.hours.fixed, r.minutes.fixed, r.days.fixed, r.hours2.fixed, r.hours.exact, r.hours.trimmed], [x.totalSeconds, x.hours, x.minutes, x.days, x.hours2, x.hoursExact, x.hoursTrim]);
});
V.dec.forEach((v, i) => {
  const r = E.decimalToTime(v.input.v, v.input.unit, v.input.sd);
  if (!r.ok) { fail++; n++; console.log('FAIL dec', i, r.errors); return; }
  const x = v.expect;
  eq('dec ' + i + ' ' + v.input.v + ' ' + v.input.unit, { neg: r.neg, exact: r.exact, totalSecondsText: r.totalSecondsText, days: r.days, hoursInDay: r.hoursInDay, minutes: r.minutes, seconds: r.seconds, totalHours: r.totalHours, minutesInHour: r.minutesInHour, secondsInMinute: r.secondsInMinute }, x);
});
V.conv.forEach((v, i) => {
  const r = E.convertUnit(v.input.v, v.input.from_, v.input.to, v.input.dp);
  if (!r.ok) { fail++; n++; console.log('FAIL conv', i, r.errors); return; }
  eq('conv ' + i + ' ' + v.input.v + ' ' + v.input.from_ + '>' + v.input.to, [r.fixed, r.trimmed, r.exact], [v.expect.fixed, v.expect.trimmed, v.expect.exact]);
});
// CEO note table and examples
const dh = (h, m, s) => E.timeToDecimal({ h: String(h), m: String(m), s: String(s), dp: 2 }).hours.fixed;
eq('15 min', dh(0, 15, 0), '0.25'); eq('30 min', dh(0, 30, 0), '0.50'); eq('45 min', dh(0, 45, 0), '0.75');
eq('1h15', dh(1, 15, 0), '1.25'); eq('1h30', dh(1, 30, 0), '1.50'); eq('2h45', dh(2, 45, 0), '2.75');
eq('8h30', dh(8, 30, 0), '8.50'); eq('12h30', dh(12, 30, 0), '12.50'); eq('8h30 is not 8.30', dh(8, 30, 0) === '8.30', false);
eq('8.75 h = 8h45m', (r => [r.totalHours, r.minutesInHour, r.secondsInMinute])(E.decimalToTime('8.75', 'hours', 0)), ['8', 45, '0']);
eq('2.5 h = 2h30m', (r => [r.totalHours, r.minutesInHour])(E.decimalToTime('2.5', 'hours', 0)), ['2', 30]);
eq('0 h', E.decimalToTime('0', 'hours', 0).totalSecondsText, '0');
eq('48 h = 2 days', E.decimalToTime('48', 'hours', 0).days, '2');
eq('0.001 h = 3.6 s', E.decimalToTime('0.001', 'hours', 1).seconds, '3.6');
eq('.5 accepted', E.decimalToTime('.5', 'hours', 0).minutesInHour, 30);
eq('5. accepted', E.decimalToTime('5.', 'hours', 0).totalHours, '5');
eq('hours to minutes', E.convertUnit('2.5', 'hours', 'minutes', 6).trimmed, '150');
eq('minutes to seconds', E.convertUnit('90', 'minutes', 'seconds', 6).trimmed, '5400');
eq('days to hours', E.convertUnit('3', 'days', 'hours', 6).trimmed, '72');
eq('hours to days', E.convertUnit('36', 'hours', 'days', 6).trimmed, '1.5');
eq('weeks to days', E.convertUnit('2', 'weeks', 'days', 0).fixed, '14');
eq('minutes to hours 20', E.convertUnit('20', 'minutes', 'hours', 4).fixed, '0.3333');
eq('negative zero not shown', E.convertUnit('-0.0000001', 'hours', 'hours', 2).fixed, '0.00');
// validation
for (const [name, r] of [
  ['time: nothing entered', E.timeToDecimal({ h: '', m: '', s: '' })], ['time: minutes 60', E.timeToDecimal({ h: '1', m: '60', s: '' })], ['time: seconds 60', E.timeToDecimal({ h: '1', m: '', s: '60' })],
  ['time: decimal minutes', E.timeToDecimal({ h: '1', m: '1.5', s: '' })], ['time: negative hours text', E.timeToDecimal({ h: '-1', m: '', s: '' })], ['time: dp 11', E.timeToDecimal({ h: '1', dp: 11 })],
  ['dec: empty', E.decimalToTime('', 'hours', 0)], ['dec: comma', E.decimalToTime('1,5', 'hours', 0)], ['dec: text', E.decimalToTime('abc', 'hours', 0)], ['dec: dot only', E.decimalToTime('.', 'hours', 0)],
  ['dec: exponent', E.decimalToTime('1e3', 'hours', 0)], ['dec: two dots', E.decimalToTime('1.2.3', 'hours', 0)], ['dec: 13 digits', E.decimalToTime('1234567890123', 'hours', 0)],
  ['dec: 11 dp', E.decimalToTime('0.12345678901', 'hours', 0)], ['dec: secDp 4', E.decimalToTime('1', 'hours', 4)], ['dec: bad unit', E.decimalToTime('1', 'fortnights', 0)],
  ['conv: bad unit', E.convertUnit('1', 'hours', 'years', 2)], ['conv: dp 11', E.convertUnit('1', 'hours', 'minutes', 11)], ['conv: empty', E.convertUnit('  ', 'hours', 'minutes', 2)],
]) { n++; if (r.ok) { fail++; console.log('FAIL should reject:', name); } }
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
