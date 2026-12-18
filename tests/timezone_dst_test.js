/* Daylight Saving calculator tests. Run: node tests/timezone_dst_test.js
   Part A: hand-worked cases. Part B: 260 (zone, year) pairs, 307 transitions, checked against tests/timezone_dst_vectors.json made by Python
   zoneinfo scanning every hour of each local year (an independent implementation); a change is matched to the hourly sample, counted from local midnight on 1 January, at which it is first seen. The pairs include real rule changes: Iran and Mexico dropping DST,
   Turkey 2016, Samoa 2011 and 2021, Paraguay 2024, Brazil 2019, Egypt 2023, Kazakhstan 2024, Morocco's Ramadan clock, Lord Howe's 30-minute change. */
'use strict';
var fs = require('fs'), path = require('path'), TZ = require(path.join(__dirname, '..', 'tools', 'timezone_engine.js'));
var pass = 0, fail = 0;
function ok(c, n, x) { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x ? '  ' + x : '')); } }
function eq(a, b, n) { ok(a === b, n, 'got ' + JSON.stringify(a) + ' expected ' + JSON.stringify(b)); }
var NOW = TZ.fieldsToSec(2026, 12, 3, 0, 0, 0);
function rep(loc, y, extra) { return TZ.dstReport(Object.assign({ location: loc, year: y, nowSec: NOW, afterSec: NOW }, extra || {})); }
function hm(f) { return TZ.fmtTime(f, false, false); }
var r;
/* London 2026 */
r = rep('Europe/London', 2026); ok(r.ok && r.observed, 'London observes DST'); eq(r.stdOffset, 'UTC+00:00', 'London standard'); eq(r.dstOffset, 'UTC+01:00', 'London DST'); eq(r.saving, 3600, 'saving 1 hour'); eq(r.stdAbbr, 'GMT', 'GMT'); eq(r.dstAbbr, 'BST', 'BST');
eq(r.transitions.length, 2, 'two changes'); eq(r.transitions[0].t, TZ.fieldsToSec(2026, 3, 29, 1, 0, 0), 'forward 29 Mar 01:00 UTC'); eq(r.transitions[0].direction, 'forward', 'forward'); eq(r.transitions[0].kind, 'dst-start', 'DST starts');
eq(r.transitions[0].weekday, 'Sunday', 'Sunday'); eq(hm(r.transitions[0].skippedFrom), '01:00', 'skipped from 01:00'); eq(hm(r.transitions[0].skippedTo), '02:00', 'skipped to 02:00'); eq(r.transitions[0].offsetBefore, 'UTC+00:00', 'before'); eq(r.transitions[0].offsetAfter, 'UTC+01:00', 'after'); eq(r.transitions[0].durationText, '1 hour', 'duration');
eq(r.transitions[1].t, TZ.fieldsToSec(2026, 10, 25, 1, 0, 0), 'back 25 Oct 01:00 UTC'); eq(r.transitions[1].direction, 'back', 'back'); eq(r.transitions[1].kind, 'dst-end', 'DST ends'); eq(hm(r.transitions[1].repeatedFrom), '01:00', 'repeated from 01:00'); eq(hm(r.transitions[1].repeatedTo), '02:00', 'repeated to 02:00');
eq(r.transitions[0].iso, '2026-03-29T01:00:00Z', 'ISO UTC');
/* New York, 02:00 to 03:00 and back */
r = rep('America/New_York', 2026); eq(r.transitions[0].t, TZ.fieldsToSec(2026, 3, 8, 7, 0, 0), 'NY forward'); eq(hm(r.transitions[0].skippedFrom), '02:00', 'NY skips 02:00'); eq(hm(r.transitions[0].skippedTo), '03:00', 'to 03:00');
eq(r.transitions[1].t, TZ.fieldsToSec(2026, 11, 1, 6, 0, 0), 'NY back'); eq(hm(r.transitions[1].repeatedFrom), '01:00', 'NY repeats 01:00'); eq(r.stdAbbr, 'EST', 'EST'); eq(r.dstAbbr, 'EDT', 'EDT');
/* southern hemisphere: the year starts in DST, so the first change is clocks back */
r = rep('Australia/Sydney', 2026); eq(r.stdOffset, 'UTC+10:00', 'Sydney standard'); eq(r.dstOffset, 'UTC+11:00', 'Sydney DST'); eq(r.transitions[0].direction, 'back', 'Sydney first change is back'); eq(r.transitions[0].kind, 'dst-end', 'DST ends in April'); eq(r.transitions[0].t, TZ.fieldsToSec(2026, 4, 4, 16, 0, 0), 'Sydney 5 Apr 03:00 local'); eq(r.transitions[1].kind, 'dst-start', 'DST starts in October'); eq(r.transitions[1].t, TZ.fieldsToSec(2026, 10, 3, 16, 0, 0), 'Sydney 4 Oct');
/* 30-minute change */
r = rep('Australia/Lord_Howe', 2026); eq(r.saving, 1800, 'Lord Howe saves 30 minutes'); eq(r.stdOffset, 'UTC+10:30', 'Lord Howe standard'); eq(r.dstOffset, 'UTC+11:00', 'Lord Howe DST'); eq(r.transitions[0].durationText, '30 minutes', '30 minute change');
/* no DST */
r = rep('Asia/Kolkata', 2026); ok(r.ok && !r.observed, 'India does not observe DST'); eq(r.dstOffset, null, 'no DST offset'); eq(r.stdOffset, 'UTC+05:30', 'India standard'); eq(r.transitions.length, 0, 'no changes'); ok(r.notes.some(function (n) { return n.code === 'none'; }), 'no-change note'); eq(r.next.forward, null, 'no next forward'); eq(r.next.back, null, 'no next back'); eq(r.saving, 0, 'no saving');
r = rep('UTC', 2026); ok(!r.observed && r.transitions.length === 0, 'UTC never changes');
/* changed government rules (Case D) */
r = rep('Asia/Tehran', 2021); ok(r.observed && r.transitions.length === 2, 'Iran observed DST in 2021'); r = rep('Asia/Tehran', 2023); ok(!r.observed && r.transitions.length === 0, 'Iran does not in 2023'); eq(r.stdOffset, 'UTC+03:30', 'Iran UTC+3:30');
r = rep('America/Mexico_City', 2022); ok(r.observed && r.transitions.length === 2, 'Mexico City had DST in 2022'); r = rep('America/Mexico_City', 2023); ok(!r.observed && r.transitions.length === 0, 'and not in 2023');
r = rep('Africa/Casablanca', 2026); ok(!r.observed, 'Morocco is not a regular DST pattern'); ok(r.transitions.length >= 2 && r.transitions.every(function (x) { return x.kind === 'offset-change'; }), 'Morocco changes are offset changes'); ok(r.notes.some(function (n) { return n.code === 'offset-change'; }), 'offset change note');
/* next changes */
r = rep('Europe/London', 2026); eq(r.next.forward.t, TZ.fieldsToSec(2027, 3, 28, 1, 0, 0), 'next forward after 3 Dec 2026'); eq(r.next.back.t, TZ.fieldsToSec(2027, 10, 31, 1, 0, 0), 'next back after 3 Dec 2026');
r = TZ.dstReport({ location: 'Australia/Sydney', year: 2026, afterSec: NOW, nowSec: NOW }); eq(r.next.forward.t, TZ.fieldsToSec(2027, 10, 2, 16, 0, 0), 'Sydney next forward is October 2027'); eq(r.next.back.t, TZ.fieldsToSec(2027, 4, 3, 16, 0, 0), 'Sydney next back is April 2027');
r = TZ.dstReport({ location: 'Europe/London', year: 2026, afterSec: TZ.fieldsToSec(2026, 6, 1, 0, 0, 0), nowSec: NOW }); eq(r.next.back.t, TZ.fieldsToSec(2026, 10, 25, 1, 0, 0), 'next back from June'); eq(r.next.forward.t, TZ.fieldsToSec(2027, 3, 28, 1, 0, 0), 'next forward from June is next March');
/* date range */
r = TZ.dstReport({ location: 'Europe/London', from: { y: 2026, mo: 3, d: 1 }, to: { y: 2026, mo: 4, d: 30 }, afterSec: NOW, nowSec: NOW }); ok(r.ok && r.mode === 'range', 'range mode'); eq(r.transitions.length, 1, 'one change in March and April'); eq(r.transitions[0].kind, 'dst-start', 'it is the start'); eq(r.stdOffset, 'UTC+00:00', 'range std'); eq(r.dstOffset, 'UTC+01:00', 'range dst');
r = TZ.dstReport({ location: 'Europe/London', from: { y: 2024, mo: 1, d: 1 }, to: { y: 2026, mo: 12, d: 31 }, afterSec: NOW, nowSec: NOW }); eq(r.transitions.length, 6, 'three years, six changes');
r = TZ.dstReport({ location: 'Europe/London', from: { y: 2026, mo: 5, d: 1 }, to: { y: 2026, mo: 5, d: 31 }, afterSec: NOW, nowSec: NOW }); eq(r.transitions.length, 0, 'no change in May'); ok(r.notes.some(function (n) { return n.code === 'none'; }), 'range note');
r = TZ.dstReport({ location: 'Europe/London', from: { y: 2026, mo: 3, d: 29 }, to: { y: 2026, mo: 3, d: 29 }, afterSec: NOW, nowSec: NOW }); eq(r.transitions.length, 1, 'single-day range catches the change day');
/* validation */
r = TZ.dstReport({ location: 'Nowhere', year: 2026 }); ok(!r.ok && r.field === 'location', 'unknown location');
r = TZ.dstReport({ location: 'London', year: 1899 }); ok(!r.ok && r.field === 'year', 'year too early'); r = TZ.dstReport({ location: 'London', year: 2101 }); ok(!r.ok, 'year too late'); r = TZ.dstReport({ location: 'London', year: 2026.5 }); ok(!r.ok, 'fractional year');
r = TZ.dstReport({ location: 'London', from: { y: 2026, mo: 5, d: 1 } }); ok(!r.ok && r.field === 'range', 'only a start date');
r = TZ.dstReport({ location: 'London', from: { y: 2026, mo: 5, d: 10 }, to: { y: 2026, mo: 5, d: 1 } }); ok(!r.ok && /before/.test(r.error), 'end before start');
r = TZ.dstReport({ location: 'London', from: { y: 2000, mo: 1, d: 1 }, to: { y: 2020, mo: 1, d: 1 } }); ok(!r.ok && /10 years/.test(r.error), 'more than 10 years');
r = TZ.dstReport({ location: 'London', from: { y: 2026, mo: 2, d: 30 }, to: { y: 2026, mo: 3, d: 1 } }); ok(!r.ok && /does not exist/.test(r.error), 'invalid start date');
r = rep('London', 2031); ok(r.notes.some(function (n) { return n.code === 'future'; }), 'future note'); r = rep('London', 1960); ok(r.notes.some(function (n) { return n.code === 'past'; }), 'past note');

/* ---------- Part B ---------- */
var V = JSON.parse(fs.readFileSync(path.join(__dirname, 'timezone_dst_vectors.json'), 'utf8')), bad = 0, n = 0;
V.cases.forEach(function (c) {
  var mine = TZ.transitionsBetween(c[0], c[2], c[3]).map(function (x) { return [c[2] + Math.ceil((x.t - c[2]) / 3600) * 3600, x.before, x.after]; }), want = c[4];
  n += want.length;
  if (JSON.stringify(mine) !== JSON.stringify(want)) { bad++; if (bad < 6) console.log('  mismatch', c[0], c[1], JSON.stringify(mine), JSON.stringify(want)); }
});
ok(bad === 0, 'transitions vs Python zoneinfo (' + V.cases.length + ' zone-years, ' + n + ' changes)', bad + ' mismatches');
ok(n > 250, 'vectors contain enough transitions', String(n));
/* every transition the report lists is internally consistent: offsets before and after match the engine at the second either side */
bad = 0;
V.cases.forEach(function (c) { var rp = TZ.dstReport({ location: c[0], year: c[1], nowSec: NOW, afterSec: NOW }); rp.transitions.forEach(function (x) { if (TZ.offsetSec(c[0], x.t - 1) !== x.before || TZ.offsetSec(c[0], x.t) !== x.after || x.deltaSec !== x.after - x.before) bad++; }); });
ok(bad === 0, 'every listed change is exact to the second', bad + ' inconsistent');
console.log('vectors: ' + V.generator + ' ' + V.tzdata);
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
