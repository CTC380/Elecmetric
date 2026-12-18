/* Independent verification for Date & Time (Mode 03). Vectors computed with Python datetime + zoneinfo (IANA tz database),
   covering DST transitions, ambiguous and non-existent local times, leap days and zones with 30/45-minute offsets. */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../tools/time_engine.js');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'time_datetime_vectors.json'), 'utf8'));
let fail = 0, n = 0;
function eq(name, got, want) { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { fail++; console.log('FAIL', name, JSON.stringify(got), '!=', JSON.stringify(want)); } }
for (const v of V) {
  const r = E.dateTimeShift(v.input);
  if (!r.ok) { fail++; n++; console.log('FAIL', v.name, r.errors); continue; }
  eq(v.name, { y: r.result.y, m: r.result.m, d: r.result.d, sod: r.result.sod, off: r.result.off, status: 'ok' }, v.expect);
  eq(v.name + ' dayChange', r.dayChange, v.dayChange);
}
function go(zone, date, hms, op, dur, extra) {
  return E.dateTimeShift(Object.assign({ zone, date, format: '24', time: { h: hms[0], m: hms[1], s: hms[2] }, op }, dur, extra || {}));
}
function at(r) { return [r.result.y, r.result.m, r.result.d, E.clockText(r.result.sod, '24'), r.result.off]; }
// CEO note example: 18 Nov 2026 10:30 PM + 3h45m = 19 Nov 2026 02:15 AM
let r = E.dateTimeShift({ zone: 'none', date: '2026-11-18', format: '12', time: { h: '10', m: '30', s: '', ap: 'PM' }, op: 'add', h: '3', m: '45' });
eq('CEO example', at(r), [2026, 11, 19, '02:15:00', 0]);
eq('CEO example in IST', at(E.dateTimeShift({ zone: 'Asia/Kolkata', date: '2026-11-18', format: '12', time: { h: '10', m: '30', s: '', ap: 'PM' }, op: 'add', h: '3', m: '45' })), [2026, 11, 19, '02:15:00', 19800]);
eq('10 PM + 3h = 1 AM next day', at(go('none', '2026-05-05', [22, 0, 0], 'add', { h: '3' })), [2026, 5, 6, '01:00:00', 0]);
// DST (New York 2026: spring 8 Mar 02:00->03:00, autumn 1 Nov 02:00->01:00)
eq('spring +1h across gap', at(go('America/New_York', '2026-03-08', [1, 30, 0], 'add', { h: '1' })), [2026, 3, 8, '03:30:00', -14400]);
eq('spring +1 calendar day lands in gap', at(go('America/New_York', '2026-03-07', [2, 30, 0], 'add', { d: '1' })), [2026, 3, 8, '03:30:00', -14400]);
eq('spring +24h elapsed', at(go('America/New_York', '2026-03-07', [12, 0, 0], 'add', { d: '1' }, { dayMode: 'elapsed' })), [2026, 3, 8, '13:00:00', -14400]);
eq('spring +1 calendar day keeps wall clock', at(go('America/New_York', '2026-03-07', [12, 0, 0], 'add', { d: '1' })), [2026, 3, 8, '12:00:00', -14400]);
eq('autumn first 01:30 +1h', at(go('America/New_York', '2026-11-01', [1, 30, 0], 'add', { h: '1' })), [2026, 11, 1, '01:30:00', -18000]);
eq('autumn second 01:30 +1h', at(go('America/New_York', '2026-11-01', [1, 30, 0], 'add', { h: '1' }, { ambiguous: 'later' })), [2026, 11, 1, '02:30:00', -18000]);
eq('autumn +24h elapsed', at(go('America/New_York', '2026-10-31', [12, 0, 0], 'add', { d: '1' }, { dayMode: 'elapsed' })), [2026, 11, 1, '11:00:00', -18000]);
eq('subtract across spring', at(go('America/New_York', '2026-03-08', [3, 30, 0], 'subtract', { h: '1' })), [2026, 3, 8, '01:30:00', -18000]);
eq('Sydney autumn 4 Apr 2027 +1d calendar', at(go('Australia/Sydney', '2027-04-03', [12, 0, 0], 'add', { d: '1' })), [2027, 4, 4, '12:00:00', 36000]);
eq('London summer +6 months of days', at(go('Europe/London', '2026-03-01', [9, 0, 0], 'add', { d: '31' })), [2026, 4, 1, '09:00:00', 3600]);
eq('leap day 2028 +1d', at(go('none', '2028-02-28', [12, 0, 0], 'add', { d: '1' })), [2028, 2, 29, '12:00:00', 0]);
eq('no leap 2027 +1d', at(go('none', '2027-02-28', [12, 0, 0], 'add', { d: '1' })), [2027, 3, 1, '12:00:00', 0]);
eq('weekday 19 Nov 2026 = Thursday', E.WEEKDAYS[go('none', '2026-11-18', [22, 30, 0], 'add', { h: '3', m: '45' }).result.weekday], 'Thursday');
eq('offset change note', go('America/New_York', '2026-03-08', [1, 30, 0], 'add', { h: '1' }).notes.some(x => /offset changes/.test(x)), true);
eq('offsetChange value', go('America/New_York', '2026-03-08', [1, 30, 0], 'add', { h: '1' }).offsetChange, 3600);
// errors
eq('nonexistent start', E.dateTimeShift({ zone: 'America/New_York', date: '2026-03-08', format: '24', time: { h: '2', m: '30', s: '0' }, op: 'add', h: '1' }).ok, false);
eq('unknown zone', go('Mars/Phobos', '2026-01-01', [1, 0, 0], 'add', { h: '1' }).ok, false);
eq('bad date', go('none', '2026-02-30', [1, 0, 0], 'add', { h: '1' }).ok, false);
eq('bad clock 25:75', go('none', '2026-01-01', [25, 75, 0], 'add', { h: '1' }).ok, false);
eq('minutes 60', go('none', '2026-01-01', [1, 0, 0], 'add', { m: '60' }).ok, false);
eq('decimal days', go('none', '2026-01-01', [1, 0, 0], 'add', { d: '1.5' }).ok, false);
eq('tz year too early', go('Asia/Kolkata', '1800-01-01', [1, 0, 0], 'add', { h: '1' }).ok, false);
eq('result out of range none', go('none', '9999-12-31', [23, 0, 0], 'add', { h: '2' }).ok, false);
eq('result before year 1', go('none', '0001-01-01', [0, 0, 0], 'subtract', { s: '1' }).ok, false);
eq('huge hours rejected', go('none', '2026-01-01', [1, 0, 0], 'add', { h: '1000000000' }).ok, false);
eq('zone injection string', E.zoneValid('<script>'), false);
eq('zone none valid', E.zoneValid('none'), true);
eq('blank duration = 0 keeps time', at(go('Asia/Kolkata', '2026-11-18', [10, 0, 0], 'add', {})), [2026, 11, 18, '10:00:00', 19800]);
// inline engine copies must match
const eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'time_engine.js'), 'utf8').trim();
for (const dir of ['add-subtract-time-calculator', 'date-time-calculator']) {
  const page = path.join(__dirname, '..', 'calculators', dir, 'index.html');
  if (!fs.existsSync(page)) continue;
  const m = /\/\*ENGINE-START\*\/([\s\S]*?)\/\*ENGINE-END\*\//.exec(fs.readFileSync(page, 'utf8'));
  n++; if (!m || m[1].trim() !== eng) { fail++; console.log('FAIL inline engine differs in', dir); }
}
console.log(n + ' checks, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
