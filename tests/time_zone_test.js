/* Independent verification for Time Zone (Mode 06). Vectors computed with Python datetime + zoneinfo (IANA tz database):
   destination local date/time, UTC offset, time difference, day change and daylight-saving status for 1,500 conversions
   (70% near DST transitions in the source zone, 1-4 destination zones each). */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../tools/time_engine.js');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'time_zone_vectors.json'), 'utf8'));
let fail = 0, n = 0;
function eq(name, got, want) { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { fail++; console.log('FAIL', name, JSON.stringify(got), '!=', JSON.stringify(want)); } }
V.forEach((v, i) => {
  const r = E.zoneConvert(v.input);
  if (!r.ok) { fail++; n++; console.log('FAIL', i, r.errors); return; }
  const x = v.expect;
  eq('vec ' + i + ' instant/source', [r.instant, r.source.off, r.source.dst], [x.instant, x.srcOff, x.srcDst]);
  eq('vec ' + i + ' results', r.results.map(q => ({ zone: q.zone, y: q.y, m: q.m, d: q.d, sod: q.sod, off: q.off, diff: q.diff, dayChange: q.dayChange, dst: q.dst })), x.results);
});
const conv = (src, dsts, date, h, m, ap, extra) => E.zoneConvert(Object.assign({ srcZone: src, dstZones: dsts, date, format: ap ? '12' : '24', time: { h: String(h), m: String(m), s: '', ap: ap || '' } }, extra || {}));
const at = (q) => [q.y, q.m, q.d, E.clockText(q.sod, '24'), q.off];
// same instant, different local times
let r = conv('Asia/Kolkata', ['America/New_York', 'Europe/London', 'Asia/Tokyo', 'Australia/Sydney'], '2026-11-02', 9, 0, 'AM');
eq('IST 9 AM -> New York', at(r.results[0]), [2026, 11, 1, '22:30:00', -18000]);
eq('IST 9 AM -> London', at(r.results[1]), [2026, 11, 2, '03:30:00', 0]);
eq('IST 9 AM -> Tokyo', at(r.results[2]), [2026, 11, 2, '12:30:00', 32400]);
eq('IST 9 AM -> Sydney (AEDT)', at(r.results[3]), [2026, 11, 2, '14:30:00', 39600]);
eq('day change -1 / 0', [r.results[0].dayChange, r.results[1].dayChange], [-1, 0]);
eq('time difference IST vs NY', r.results[0].diff, -37800);
eq('diffText', E.diffText(-37800), '10h 30m behind the source');
eq('diffText same', E.diffText(0), 'Same UTC offset');
eq('diffText ahead', E.diffText(19800), '5h 30m ahead of the source');
eq('same instant UTC', r.instant, Date.UTC(2026, 10, 2, 3, 30, 0) / 1000);
// DST status
eq('NY July dst', E.dstStatus('America/New_York', Date.UTC(2026, 6, 1) / 1000).state, 'dst');
eq('NY January standard', E.dstStatus('America/New_York', Date.UTC(2026, 0, 15) / 1000).state, 'standard');
eq('Kolkata none', E.dstStatus('Asia/Kolkata', Date.UTC(2026, 6, 1) / 1000).state, 'none');
eq('UTC none', E.dstStatus('UTC', Date.UTC(2026, 6, 1) / 1000).state, 'none');
eq('Sydney January dst', E.dstStatus('Australia/Sydney', Date.UTC(2027, 0, 15) / 1000).state, 'dst');
eq('Sydney July standard', E.dstStatus('Australia/Sydney', Date.UTC(2026, 6, 15) / 1000).state, 'standard');
eq('London July dst', E.dstStatus('Europe/London', Date.UTC(2026, 6, 1) / 1000).state, 'dst');
// DST transition edges
r = conv('America/New_York', ['Europe/London'], '2026-03-08', 1, 30, '');
eq('NY spring eve -> London', at(r.results[0]), [2026, 3, 8, '06:30:00', 0]);
r = conv('America/New_York', ['Asia/Kolkata'], '2026-03-08', 3, 30, '');
eq('NY 3:30 EDT -> IST', at(r.results[0]), [2026, 3, 8, '13:00:00', 19800]);
eq('source dst status after spring', r.source.dst, 'dst');
r = conv('America/New_York', ['Europe/London'], '2026-11-01', 1, 30, '', { ambiguous: 'later' });
eq('NY autumn second 01:30 -> London', at(r.results[0]), [2026, 11, 1, '06:30:00', 0]);
eq('ambiguous note', r.notes.length, 1);
r = conv('America/New_York', ['Europe/London'], '2026-11-01', 1, 30, '', { ambiguous: 'earlier' });
eq('NY autumn first 01:30 -> London', at(r.results[0]), [2026, 11, 1, '05:30:00', 0]);
eq('London summer->winter transition', at(conv('Europe/London', ['Asia/Kolkata'], '2026-10-25', 0, 30, '').results[0]), [2026, 10, 25, '05:00:00', 19800]);
eq('same zone same time', (q => [at(q), q.diff, q.dayChange])(conv('Asia/Kolkata', ['Asia/Kolkata'], '2026-05-05', 10, 15, '').results[0]), [[2026, 5, 5, '10:15:00', 19800], 0, 0]);
eq('Kathmandu +5:45', conv('UTC', ['Asia/Kathmandu'], '2026-05-05', 0, 0, '').results[0].off, 20700);
eq('date line: Auckland vs Honolulu day', conv('Pacific/Auckland', ['Pacific/Honolulu'], '2026-07-01', 9, 0, '').results[0].dayChange, -1);
eq('leap day carry', at(conv('Asia/Tokyo', ['America/Los_Angeles'], '2028-03-01', 5, 0, '').results[0]).slice(0, 3), [2028, 2, 29]);
eq('12-hour noon/midnight', [at(conv('UTC', ['UTC'], '2026-05-05', 12, 0, 'AM').results[0])[3], at(conv('UTC', ['UTC'], '2026-05-05', 12, 0, 'PM').results[0])[3]], ['00:00:00', '12:00:00']);
// errors
const okOrErr = (name, res) => { n++; if (res.ok) { fail++; console.log('FAIL should reject:', name); } };
okOrErr('gap source', conv('America/New_York', ['Asia/Kolkata'], '2026-03-08', 2, 30, ''));
okOrErr('unknown source', conv('Mars/Phobos', ['Asia/Kolkata'], '2026-03-08', 2, 30, ''));
okOrErr('unknown dest', conv('Asia/Kolkata', ['Mars/Phobos'], '2026-03-08', 2, 30, ''));
okOrErr('no dest', conv('Asia/Kolkata', [], '2026-03-08', 2, 30, ''));
okOrErr('9 dest', conv('Asia/Kolkata', Array(9).fill('UTC'), '2026-03-08', 2, 30, ''));
okOrErr('none zone not allowed', conv('none', ['UTC'], '2026-03-08', 2, 30, ''));
okOrErr('bad date', conv('UTC', ['UTC'], '2026-02-30', 2, 30, ''));
okOrErr('year 1800', conv('UTC', ['UTC'], '1800-01-01', 2, 30, ''));
okOrErr('25:75', conv('UTC', ['UTC'], '2026-01-01', 25, 75, ''));
okOrErr('12h hour 13', conv('UTC', ['UTC'], '2026-01-01', 13, 0, 'AM'));
okOrErr('blank zone', conv('', ['UTC'], '2026-01-01', 1, 0, ''));
okOrErr('script as zone', conv('<script>', ['UTC'], '2026-01-01', 1, 0, ''));
// zone abbreviations (CEO note section 9): local names, not GMT+x
{ const t = Date.UTC(2026, 11, 14, 4, 30) / 1000, tj = Date.UTC(2026, 6, 14, 4, 30) / 1000;
  const want = [['Asia/Kolkata','IST'],['Asia/Dubai','GST'],['Asia/Singapore','SGT'],['Asia/Tokyo','JST'],['Europe/Berlin','CET'],['Europe/London','GMT'],['America/New_York','EST'],['Australia/Sydney','AEDT'],['UTC','UTC']];
  want.forEach(([z, a]) => eq('abbr ' + z, E.zoneAbbr(z, t), a));
  eq('abbr Berlin summer', E.zoneAbbr('Europe/Berlin', tj), 'CEST'); eq('abbr Sydney winter', E.zoneAbbr('Australia/Sydney', tj), 'AEST');
  eq('abbr none', E.zoneAbbr('none', t), ''); }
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
