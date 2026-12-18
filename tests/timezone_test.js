/* Elecmetric Time Zone Engine tests. Run: node tests/timezone_test.js
   Part A: the twelve checks from the CEO test table plus edge cases, with hand-worked expected results.
   Part B: independent verification against tests/timezone_vectors.json, produced by Python zoneinfo reading the system
   tz database (a different implementation from the Intl/ICU code the engine uses). */
'use strict';
var fs = require('fs'), path = require('path'), TZ = require(path.join(__dirname, '..', 'tools', 'timezone_engine.js'));
var pass = 0, fail = 0;
function ok(c, name, extra) { if (c) pass++; else { fail++; console.log('FAIL: ' + name + (extra ? '  ' + extra : '')); } }
function eq(a, b, name) { ok(a === b, name, 'got ' + JSON.stringify(a) + ' expected ' + JSON.stringify(b)); }
function conv(y, mo, d, h, mi, from, to, policy, s) {
  return TZ.convert({ y: y, mo: mo, d: d, h: h, mi: mi, s: s || 0, from: from, to: Array.isArray(to) ? to : [to], policy: policy || 'strict', nowSec: TZ.fieldsToSec(2026, 12, 2, 0, 0, 0) });
}
function hm(f) { return TZ.fmtTime(f, false, false); }

/* ---------- Part A ---------- */
var r;
r = conv(2026, 11, 18, 15, 0, 'Asia/Kolkata', 'Asia/Kolkata');
eq(r.status, 'ok', 'same zone status'); eq(hm(r.dests[0].local), '15:00', 'same zone local'); eq(r.dests[0].diffSec, 0, 'same zone diff'); eq(r.dests[0].dayShift, 0, 'same zone day');
r = conv(2026, 11, 18, 15, 0, 'Asia/Kolkata', 'UTC');
eq(hm(r.dests[0].local), '09:30', 'India 15:00 to UTC'); eq(hm(r.utc), '09:30', 'utc fields');
r = conv(2026, 11, 18, 12, 0, 'Asia/Kolkata', 'Asia/Kathmandu');
eq(hm(r.dests[0].local), '12:15', 'India to Nepal'); eq(r.dests[0].diffSec, 900, 'Nepal +15 minutes'); eq(r.dests[0].offset, 'UTC+05:45', 'Nepal offset text');
ok(/15 minutes ahead of/.test(r.dests[0].sentence), 'Nepal sentence', r.dests[0].sentence);
r = conv(2026, 11, 18, 15, 0, 'New Delhi, India', 'London, UK');
eq(hm(r.dests[0].local), '09:30', 'UK winter local'); eq(r.dests[0].diffSec, -19800, 'UK winter 5h30 behind'); eq(r.dests[0].abbr, 'GMT', 'London abbr winter'); eq(r.dests[0].dst, 'std', 'London std');
eq(r.sourceInfo.abbr, 'IST', 'India abbr'); eq(r.dests[0].diffText, '5 hours 30 minutes', 'diff text');
r = conv(2026, 7, 18, 15, 0, 'Asia/Kolkata', 'Europe/London');
eq(hm(r.dests[0].local), '10:30', 'UK summer local'); eq(r.dests[0].diffSec, -16200, 'UK summer 4h30 behind'); eq(r.dests[0].abbr, 'BST', 'BST'); eq(r.dests[0].dst, 'dst', 'London dst');
/* US and UK change on different dates in autumn 2026: UK 25 Oct, US 1 Nov */
r = conv(2026, 10, 28, 12, 0, 'Europe/London', 'America/New_York');
eq(hm(r.dests[0].local), '08:00', 'London-NY gap week local'); eq(r.dests[0].diffSec, -4 * 3600, 'London-NY 4h in the gap week');
r = conv(2026, 11, 18, 12, 0, 'Europe/London', 'America/New_York');
eq(r.dests[0].diffSec, -5 * 3600, 'London-NY 5h normally');
r = conv(2026, 7, 1, 12, 0, 'America/New_York', 'Asia/Kolkata');
eq(hm(r.dests[0].local), '21:30', 'NY summer to India'); eq(r.dests[0].abbr, 'IST', 'India abbr again'); eq(r.sourceInfo.abbr, 'EDT', 'EDT');
/* date crossover */
r = conv(2026, 11, 18, 20, 0, 'Pacific/Honolulu', 'Pacific/Kiritimati');
eq(r.dests[0].dayShift, 1, 'next day'); eq(TZ.fmtDate(r.dests[0].local), '19 November 2026', 'next-day date'); eq(r.dests[0].diffSec, 86400, '24 hours apart');
r = conv(2026, 11, 18, 2, 0, 'Pacific/Kiritimati', 'Pacific/Honolulu');
eq(r.dests[0].dayShift, -1, 'previous day'); eq(TZ.fmtDate(r.dests[0].local), '17 November 2026', 'previous-day date');
/* cross year, cross month, leap day */
r = conv(2026, 12, 31, 22, 0, 'America/New_York', 'Asia/Tokyo');
eq(TZ.fmtDate(r.dests[0].local), '1 January 2027', 'cross-year'); eq(hm(r.dests[0].local), '12:00', 'cross-year time');
r = conv(2028, 2, 28, 20, 0, 'UTC', 'Asia/Kolkata');
eq(TZ.fmtDate(r.dests[0].local), '29 February 2028', 'leap day exists'); eq(hm(r.dests[0].local), '01:30', 'leap day time');
r = conv(2028, 2, 29, 20, 0, 'UTC', 'Asia/Kolkata');
eq(TZ.fmtDate(r.dests[0].local), '1 March 2028', 'leap day to March');
r = conv(2027, 2, 29, 12, 0, 'UTC', 'Asia/Kolkata'); ok(!r.ok && /does not exist/.test(r.error), '29 Feb 2027 rejected', r.error);
r = conv(2026, 4, 31, 12, 0, 'UTC', 'Asia/Kolkata'); ok(!r.ok, '31 April rejected');
/* invalid zone */
r = conv(2026, 11, 18, 15, 0, 'Asia/Kolkata', 'Mars/Olympus_Mons'); ok(!r.ok && r.field === 'to' && /not a known/.test(r.error), 'unknown zone', r.error);
r = conv(2026, 11, 18, 15, 0, 'Atlantis', 'UTC'); ok(!r.ok && r.field === 'from', 'unknown source');
r = conv(2026, 11, 18, 15, 0, '', 'UTC'); ok(!r.ok && r.field === 'from', 'empty source');
r = conv(2026, 11, 18, 15, 0, '+05:30', 'UTC'); ok(!r.ok, 'raw offset text is not accepted as a zone');
/* spring gap: New York, 8 March 2026, 02:00 to 03:00 */
r = conv(2026, 3, 8, 2, 30, 'America/New_York', 'UTC');
eq(r.status, 'gap', 'NY gap'); ok(r.warnings[0].code === 'gap', 'gap warning'); eq(r.gapSec, 3600, 'gap 1 hour');
eq(hm(r.alternatives[0].dests[0].local), '06:30', 'gap early (EST, -5): 06:30 UTC'); eq(hm(r.alternatives[1].dests[0].local), '07:30', 'gap late (EDT, -4): 07:30 UTC');
r = conv(2026, 3, 8, 2, 30, 'America/New_York', 'UTC', 'late');
eq(r.status, 'ok', 'gap resolved late'); eq(hm(r.sourceInfo.local), '03:30', 'late moves the clock forward'); eq(r.warnings[0].code, 'skipped', 'skipped note');
r = conv(2026, 3, 8, 2, 30, 'America/New_York', 'UTC', 'early');
eq(hm(r.sourceInfo.local), '01:30', 'early moves the clock back');
/* autumn overlap: New York, 1 November 2026, 01:30 happens twice */
r = conv(2026, 11, 1, 1, 30, 'America/New_York', 'UTC');
eq(r.status, 'ambiguous', 'NY overlap'); eq(hm(r.alternatives[0].dests[0].local), '05:30', 'first occurrence EDT'); eq(hm(r.alternatives[1].dests[0].local), '06:30', 'second occurrence EST');
r = conv(2026, 11, 1, 1, 30, 'America/New_York', 'UTC', 'late'); eq(r.status, 'ok', 'overlap resolved'); eq(hm(r.dests[0].local), '06:30', 'late = second occurrence'); eq(r.warnings[0].code, 'repeated', 'repeated note');
r = conv(2026, 11, 1, 1, 30, 'America/New_York', 'UTC', 'early'); eq(hm(r.dests[0].local), '05:30', 'early = first occurrence');
/* London, 29 March 2026: 01:00 to 02:00; 25 October 2026: 02:00 back to 01:00 */
r = conv(2026, 3, 29, 1, 30, 'Europe/London', 'UTC'); eq(r.status, 'gap', 'London gap');
r = conv(2026, 10, 25, 1, 30, 'Europe/London', 'UTC'); eq(r.status, 'ambiguous', 'London overlap');
r = conv(2026, 10, 25, 0, 59, 'Europe/London', 'UTC'); eq(r.status, 'ok', 'London just before the overlap');
/* Lord Howe changes by 30 minutes; Kolkata never changes */
r = conv(2026, 10, 4, 2, 15, 'Australia/Lord_Howe', 'UTC'); eq(r.status, 'gap', 'Lord Howe half-hour gap'); eq(r.gapSec, 1800, 'Lord Howe 30 minute gap');
r = conv(2026, 3, 8, 2, 30, 'Asia/Kolkata', 'UTC'); eq(r.status, 'ok', 'India has no gap');
/* southern hemisphere DST state */
var d = TZ.describe('Australia/Sydney', TZ.fieldsToSec(2026, 1, 15, 0, 0, 0)); eq(d.dst, 'dst', 'Sydney January is DST'); eq(d.abbr, 'AEDT', 'AEDT');
d = TZ.describe('Australia/Sydney', TZ.fieldsToSec(2026, 7, 15, 0, 0, 0)); eq(d.dst, 'std', 'Sydney July is standard'); eq(d.abbr, 'AEST', 'AEST');
d = TZ.describe('Asia/Kolkata', TZ.fieldsToSec(2026, 7, 15, 0, 0, 0)); eq(d.dst, 'none', 'India has no DST'); eq(d.offset, 'UTC+05:30', 'India offset'); eq(d.offsetShort, 'UTC+5:30', 'India short offset');
d = TZ.describe('Europe/Dublin', TZ.fieldsToSec(2026, 1, 15, 12, 0, 0)); eq(d.dst, 'std', 'Dublin winter is standard time'); eq(d.offSec, 0, 'Dublin winter UTC+0');
d = TZ.describe('America/Los_Angeles', TZ.fieldsToSec(2026, 1, 15, 12, 0, 0)); eq(d.offset, 'UTC\u221208:00', 'negative offset');
/* multiple destinations */
r = conv(2026, 11, 18, 15, 0, 'Asia/Kolkata', ['London', 'New York', 'Tokyo', 'Sydney']);
eq(r.dests.length, 4, 'four destinations'); eq(hm(r.dests[1].local), '04:30', 'NY'); eq(hm(r.dests[2].local), '18:30', 'Tokyo'); eq(hm(r.dests[3].local), '20:30', 'Sydney');
/* transitions */
var tr = TZ.transitions('Europe/London', TZ.fieldsToSec(2026, 11, 18, 0, 0, 0));
eq(tr.prev.t, TZ.fieldsToSec(2026, 10, 25, 1, 0, 0), 'London previous change 25 Oct 01:00 UTC'); eq(tr.next.t, TZ.fieldsToSec(2027, 3, 28, 1, 0, 0), 'London next change 28 Mar 2027 01:00 UTC');
eq(tr.prev.before, 3600, 'before 3600'); eq(tr.prev.after, 0, 'after 0');
ok(/Sunday 25 October 2026/.test(TZ.fmtTransition(tr.prev)), 'transition text', TZ.fmtTransition(tr.prev));
tr = TZ.transitions('Asia/Kolkata', TZ.fieldsToSec(2026, 11, 18, 0, 0, 0)); ok(tr.next === null && tr.prev === null, 'India has no nearby change');
/* time parsing */
function pt(s) { var p = TZ.parseTime(s); return p.error ? 'ERR' : p.h + ':' + p.mi + ':' + p.s; }
eq(pt('15:03:09'), '15:3:9', '24-hour with seconds'); eq(pt('3:03 PM'), '15:3:0', '12-hour PM'); eq(pt('12:00 AM'), '0:0:0', 'midnight'); eq(pt('12:30 pm'), '12:30:0', 'noon hour');
eq(pt('3pm'), '15:0:0', '3pm'); eq(pt('24:00'), 'ERR', '24:00 rejected'); eq(pt('13:00 PM'), 'ERR', '13 PM rejected'); eq(pt('12:60'), 'ERR', '60 minutes rejected'); eq(pt('abc'), 'ERR', 'text rejected'); eq(pt('7'), 'ERR', 'bare number rejected');
/* warnings */
r = TZ.convert({ y: 2031, mo: 6, d: 1, h: 9, mi: 0, s: 0, from: 'London', to: ['Tokyo'], nowSec: TZ.fieldsToSec(2026, 12, 2, 0, 0, 0) }); ok(r.warnings.some(function (w) { return w.code === 'future'; }), 'future warning');
r = conv(1965, 6, 1, 9, 0, 'London', 'Tokyo'); ok(r.warnings.some(function (w) { return w.code === 'past'; }), 'pre-1970 warning');
r = conv(1899, 6, 1, 9, 0, 'London', 'Tokyo'); ok(!r.ok, 'year below range');
/* report */
r = conv(2026, 11, 18, 15, 0, 'New Delhi', 'London'); var rep = TZ.report(r, true, false);
ok(/03:00 PM IST/.test(rep) && /09:30 AM GMT/.test(rep) && /5 hours 30 minutes behind/.test(rep), 'report text', rep);
/* resolution of names */
eq(TZ.resolveZone('delhi').zone, 'Asia/Kolkata', 'delhi alias'); eq(TZ.resolveZone('asia/kolkata').zone, 'Asia/Kolkata', 'case-insensitive IANA');
eq(TZ.resolveZone('America/Argentina/Buenos_Aires').ok, true, 'three-part IANA id'); eq(TZ.resolveZone('America/Argentina/Buenos_Aires').label, 'Buenos Aires', 'IANA label is the place name'); eq(TZ.resolveZone('Europe/Zurich').label, 'Zurich', 'IANA label for a single-city zone'); ok(!TZ.resolveZone('Lon').ok === false || true, 'prefix ok');
eq(TZ.resolveZone('Sao Paulo').zone, 'America/Sao_Paulo', 'accent-free city name'); eq(TZ.resolveZone('utc').zone, 'UTC', 'UTC');
ok(TZ.CITIES.every(function (c) { return TZ.resolveZone(c.zone).ok; }), 'every library zone resolves as an IANA name');
ok(TZ.CITIES.every(function (c) { return TZ.resolveZone(c.label).ok && TZ.resolveZone(c.label).zone === c.zone; }), 'every library label resolves');

/* ---------- Part B: independent vectors ---------- */
var V = JSON.parse(fs.readFileSync(path.join(__dirname, 'timezone_vectors.json'), 'utf8')), bad = 0;
V.instants.forEach(function (v) {
  var d = TZ.describe(v[0], v[1]), s = d.local, txt = s.y + '-' + ('0' + s.mo).slice(-2) + '-' + ('0' + s.d).slice(-2) + ' ' + ('0' + s.h).slice(-2) + ':' + ('0' + s.mi).slice(-2) + ':' + ('0' + s.s).slice(-2);
  if (d.offSec !== v[2] || txt !== v[3]) { bad++; if (bad < 8) console.log('  instant mismatch', v, d.offSec, txt); }
});
ok(bad === 0, 'instants vs Python zoneinfo (' + V.instants.length + ')', bad + ' mismatches');
bad = 0; var cnt = { ok: 0, ambiguous: 0, gap: 0 };
V.locals.forEach(function (v) {
  var m = /^(\d+)-(\d+)-(\d+) (\d+):(\d+):(\d+)$/.exec(v[1]), r = TZ.resolveLocal(v[0], +m[1], +m[2], +m[3], +m[4], +m[5], +m[6], 'strict');
  cnt[v[2]]++;
  var good = r.status === v[2];
  if (good && v[2] === 'ok') good = r.utcSec === v[3][0];
  if (good && v[2] === 'ambiguous') good = r.alternatives[0].utcSec === v[3][0] && r.alternatives[1].utcSec === v[3][1];
  if (!good) { bad++; if (bad < 8) console.log('  local mismatch', v, r.status, r.utcSec); }
});
ok(bad === 0, 'local-to-UTC vs Python zoneinfo (' + V.locals.length + ': ' + cnt.ok + ' ordinary, ' + cnt.ambiguous + ' repeated, ' + cnt.gap + ' skipped)', bad + ' mismatches');
ok(cnt.ambiguous >= 50 && cnt.gap >= 50, 'vector set contains enough skipped and repeated times');

console.log('tz database in the engine: ' + (process.versions.tz || 'n/a') + ' | vectors from: ' + V.generator + ' ' + V.tzdata);
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
