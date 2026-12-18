/* Time Difference tests. Run: node tests/timezone_difference_test.js
   Part A: hand-worked cases. Part B: 160 random zone pairs and start dates checked against tests/timezone_difference_vectors.json,
   made by Python zoneinfo scanning every hour for a year (an independent implementation). */
'use strict';
var fs = require('fs'), path = require('path'), TZ = require(path.join(__dirname, '..', 'tools', 'timezone_engine.js'));
var pass = 0, fail = 0;
function ok(c, n, x) { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x ? '  ' + x : '')); } }
function eq(a, b, n) { ok(a === b, n, 'got ' + JSON.stringify(a) + ' expected ' + JSON.stringify(b)); }
var NOW = TZ.fieldsToSec(2026, 12, 3, 0, 0, 0);
function td(y, mo, d, from, to, h, mi) { return TZ.timeDifference({ y: y, mo: mo, d: d, h: h, mi: mi, from: from, to: to, nowSec: NOW }); }
var r;
r = td(2026, 11, 18, 'Asia/Kolkata', 'Asia/Kathmandu'); eq(r.diffSec, 900, 'Nepal is 15 minutes ahead'); eq(r.signed, '+00:15', 'signed'); eq(r.ahead, 'b', 'ahead is second');
eq(r.sentence, 'Kathmandu is 15 minutes ahead of Kolkata.', 'sentence uses the place name of an IANA zone');
eq(r.formula, 'UTC+05:45 \u2212 UTC+05:30 = +00:15', 'formula'); eq(r.dayShift, 0, 'same day');
r = td(2026, 11, 18, 'New Delhi', 'Kathmandu'); eq(r.sentence, 'Kathmandu is 15 minutes ahead of New Delhi.', 'city names in the sentence'); eq(r.reverse, 'New Delhi is 15 minutes behind Kathmandu.', 'reverse sentence');
r = td(2026, 11, 18, 'New Delhi', 'London'); eq(r.diffSec, -19800, 'winter India-UK'); eq(r.ahead, 'a', 'India ahead'); eq(r.diffText, '5 hours 30 minutes', 'duration text');
r = td(2026, 7, 17, 'New Delhi', 'London'); eq(r.diffSec, -16200, 'summer India-UK');
r = td(2026, 11, 18, 'New Delhi', 'New Delhi'); eq(r.diffSec, 0, 'same place'); eq(r.ahead, null, 'nobody ahead'); ok(/same clock time/.test(r.sentence), 'same sentence'); eq(r.reverse, '', 'no reverse sentence');
r = td(2026, 11, 18, 'Pacific/Honolulu', 'Pacific/Kiritimati', 20, 0); eq(r.diffSec, 86400, '24 hour difference'); eq(r.dayShift, 1, 'next calendar day'); eq(r.diffText, '24 hours', '24 hours text');
r = td(2026, 11, 18, 'Pacific/Kiritimati', 'Pacific/Honolulu', 2, 0); eq(r.dayShift, -1, 'previous calendar day');
r = td(2026, 11, 18, 'Asia/Kolkata', 'Australia/Lord_Howe'); eq(r.b.offSec, 39600, 'Lord Howe is UTC+11 in November (DST)'); eq(r.diffSec, 39600 - 19800, 'Lord Howe vs India');
r = td(2026, 7, 17, 'Asia/Kolkata', 'Australia/Lord_Howe'); eq(r.diffSec, 37800 - 19800, 'Lord Howe winter is UTC+10:30');
r = td(2026, 11, 18, 'Asia/Kolkata', 'Asia/Kabul'); eq(r.diffSec, -3600, 'Afghanistan is UTC+4:30');
r = td(2026, 11, 18, 'Pacific/Chatham', 'Asia/Kathmandu'); eq(r.diffSec, 20700 - 49500, 'Chatham UTC+13:45 in November');
/* London - New York through 2026 */
r = td(2026, 1, 1, 'Europe/London', 'America/New_York'); var ch = r.timeline.changes;
eq(r.timeline.start, -18000, 'timeline starts at -5h'); eq(ch.length, 4, 'four changes in the year');
eq(ch[0].t, TZ.fieldsToSec(2026, 3, 8, 7, 0, 0), 'US forward 8 Mar 07:00 UTC'); eq(ch[0].after, -14400, 'to -4h');
eq(ch[1].t, TZ.fieldsToSec(2026, 3, 29, 1, 0, 0), 'UK forward 29 Mar'); eq(ch[1].after, -18000, 'back to -5h');
eq(ch[2].t, TZ.fieldsToSec(2026, 10, 25, 1, 0, 0), 'UK back 25 Oct'); eq(ch[2].after, -14400, '-4h in the gap week');
eq(ch[3].t, TZ.fieldsToSec(2026, 11, 1, 6, 0, 0), 'US back 1 Nov'); eq(ch[3].after, -18000, '-5h again');
ok(r.warnings.some(function (w) { return w.code === 'soon' || w.code === 'changes-today'; }) === false, 'no near-change warning on 1 Jan');
/* near-change and same-day warnings */
r = td(2026, 3, 5, 'Europe/London', 'America/New_York'); ok(r.warnings.some(function (w) { return w.code === 'soon' && /8 March 2026/.test(w.text); }), 'warns that the difference changes on 8 March', JSON.stringify(r.warnings));
r = td(2026, 3, 8, 'Europe/London', 'America/New_York', 12, 0); ok(r.warnings.some(function (w) { return w.code === 'changes-today'; }), 'changes during 8 March in the first location');
eq(r.diffSec, -14400, 'afternoon of 8 March the difference is already 4 hours');
r = td(2026, 3, 7, 'Europe/London', 'America/New_York', 12, 0); eq(r.diffSec, -18000, 'day before: 5 hours');
/* skipped and repeated local times */
r = td(2026, 3, 8, 'America/New_York', 'UTC', 2, 30); ok(r.warnings.some(function (w) { return w.code === 'skipped'; }), 'skipped time noted'); eq(r.diffSec, 14400, 'uses the post-gap offset');
r = td(2026, 11, 1, 'America/New_York', 'UTC', 1, 30); ok(r.warnings.some(function (w) { return w.code === 'repeated'; }), 'repeated time noted'); eq(r.diffSec, 18000, 'second occurrence is EST');
/* no changes: India vs Singapore */
r = td(2026, 1, 1, 'Asia/Kolkata', 'Asia/Singapore'); eq(r.timeline.changes.length, 0, 'India-Singapore never changes'); eq(r.diffSec, 9000, 'India-Singapore 2h30');
/* southern hemisphere: Sydney vs London has up to 4 changes */
r = td(2026, 1, 1, 'Europe/London', 'Australia/Sydney'); ok(r.timeline.changes.length >= 3, 'Sydney vs London changes several times', String(r.timeline.changes.length));
/* validation */
r = td(2026, 2, 30, 'London', 'Paris'); ok(!r.ok && /does not exist/.test(r.error), 'invalid date'); r = td(2026, 11, 18, 'Atlantis', 'Paris'); ok(!r.ok && r.field === 'from', 'unknown first'); r = td(2026, 11, 18, 'London', ''); ok(!r.ok && r.field === 'to', 'empty second');
r = TZ.timeDifference({ y: 2026, mo: 11, d: 18, from: 'London', to: 'Paris', nowSec: NOW }); eq(r.a.local.h, 12, 'time defaults to noon');
r = TZ.timeDifference({ y: 2031, mo: 6, d: 1, from: 'London', to: 'Paris', nowSec: NOW }); ok(r.warnings.some(function (w) { return w.code === 'future'; }), 'future warning');
eq(TZ.fmtHM(-5400), '\u221201:30', 'fmtHM negative'); eq(TZ.fmtHM(0), '+00:00', 'fmtHM zero'); eq(TZ.fmtHM(20700), '+05:45', 'fmtHM quarter hour');

/* ---------- Part B ---------- */
var V = JSON.parse(fs.readFileSync(path.join(__dirname, 'timezone_difference_vectors.json'), 'utf8')), bad = 0, nChanges = 0;
V.cases.forEach(function (c) {
  var tl = TZ.diffTimeline(c[0], c[1], c[2], 366), end = c[2] + 366 * 86400;
  if (tl.start !== c[3]) { bad++; console.log('  start mismatch', c[0], c[1], tl.start, c[3]); return; }
  var mine = tl.changes.filter(function (x) { return x.t <= end; }).map(function (x) { return [Math.ceil(x.t / 3600) * 3600, x.after]; }), want = c[4];
  nChanges += want.length;
  if (JSON.stringify(mine) !== JSON.stringify(want)) { bad++; if (bad < 6) console.log('  timeline mismatch', c[0], c[1], new Date(c[2] * 1000).toISOString(), JSON.stringify(mine), JSON.stringify(want)); }
});
ok(bad === 0, 'timelines vs Python zoneinfo (' + V.cases.length + ' pairs, ' + nChanges + ' changes)', bad + ' mismatches');
ok(nChanges > 150, 'vectors contain enough changes', String(nChanges));
console.log('vectors: ' + V.generator + ' ' + V.tzdata);
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
