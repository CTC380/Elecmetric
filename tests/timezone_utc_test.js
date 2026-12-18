/* UTC Converter, Unix timestamp and ISO 8601 tests. Run: node tests/timezone_utc_test.js
   Part A: hand-worked cases, including the CEO test table. Part B: tests/timezone_utc_vectors.json made with Python zoneinfo and datetime
   (900 instants with ISO strings, offsets, daylight-saving flag and day shift; 700 ISO strings to parse; Unix timestamps). */
'use strict';
var fs = require('fs'), path = require('path'), TZ = require(path.join(__dirname, '..', 'tools', 'timezone_engine.js'));
var pass = 0, fail = 0;
function ok(c, n, x) { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x ? '  ' + x : '')); } }
function eq(a, b, n) { ok(a === b, n, 'got ' + JSON.stringify(a) + ' expected ' + JSON.stringify(b)); }
var NOW = TZ.fieldsToSec(2026, 12, 3, 0, 0, 0);
function hm(f) { return TZ.fmtTime(f, false, false); }
var r;
/* A. UTC to local */
r = TZ.utcToLocal({ y: 2026, mo: 11, d: 18, h: 9, mi: 30, s: 0, to: ['Asia/Kolkata', 'Europe/London', 'America/New_York', 'Asia/Kathmandu'], nowSec: NOW });
ok(r.ok, 'utc to local ok'); eq(r.info.iso, '2026-11-18T09:30:00Z', 'UTC ISO'); eq(r.info.unixSec, 1794994200, 'unix seconds'); eq(r.info.unixMs, 1794994200000, 'unix ms'); eq(r.info.weekday, 'Wednesday', 'weekday');
eq(hm(r.dests[0].local), '15:00', 'India 15:00'); eq(r.dests[0].iso, '2026-11-18T15:00:00+05:30', 'India ISO'); eq(r.dests[0].abbr, 'IST', 'IST');
eq(hm(r.dests[1].local), '09:30', 'London 09:30'); eq(r.dests[1].iso, '2026-11-18T09:30:00+00:00', 'London ISO keeps +00:00'); eq(r.dests[1].dst, 'std', 'London standard time');
eq(hm(r.dests[2].local), '04:30', 'New York 04:30'); eq(r.dests[2].abbr, 'EST', 'EST'); eq(hm(r.dests[3].local), '15:15', 'Kathmandu 15:15'); eq(r.dests[3].offsetFromUtc, '+05:45', 'Nepal offset');
/* UTC summer: DST states */
r = TZ.utcToLocal({ y: 2026, mo: 7, d: 17, h: 12, mi: 0, to: ['London', 'New York', 'Sydney', 'Asia/Kolkata'], nowSec: NOW });
eq(r.dests[0].dst, 'dst', 'London BST in July'); eq(r.dests[0].abbr, 'BST', 'BST'); eq(r.dests[1].abbr, 'EDT', 'EDT'); eq(r.dests[2].dst, 'std', 'Sydney standard in July'); eq(r.dests[3].dst, 'none', 'India none');
/* date crossover relative to UTC */
r = TZ.utcToLocal({ y: 2026, mo: 11, d: 18, h: 9, mi: 30, to: ['Pacific/Honolulu', 'Pacific/Kiritimati', 'UTC'], nowSec: NOW });
eq(r.dests[0].dayShift, -1, 'Honolulu is the previous day'); eq(r.dests[0].dayText, 'Previous calendar day (\u22121)', 'previous day text'); eq(r.dests[1].dayShift, 0, 'Kiritimati same day at 09:30 UTC'); eq(r.dests[2].dayShift, 0, 'UTC same day');
r = TZ.utcToLocal({ y: 2026, mo: 11, d: 18, h: 12, mi: 0, to: ['Pacific/Kiritimati', 'Pacific/Honolulu'], nowSec: NOW }); eq(r.dests[0].dayShift, 1, 'Kiritimati next day at 12:00 UTC'); eq(r.dests[1].dayShift, 0, 'Honolulu same day at 12:00 UTC');
/* validation */
r = TZ.utcToLocal({ y: 2026, mo: 2, d: 30, h: 1, mi: 0, to: ['London'] }); ok(!r.ok && /does not exist/.test(r.error), 'invalid UTC date');
r = TZ.utcToLocal({ y: 2026, mo: 11, d: 18, h: 24, mi: 0, to: ['London'] }); ok(!r.ok, '24:00 rejected');
r = TZ.utcToLocal({ y: 2026, mo: 11, d: 18, h: 9, mi: 0, to: ['London', 'Mars/Base'] }); ok(!r.ok && r.field === 'to' && r.index === 1, 'unknown destination');
r = TZ.utcToLocal({ y: 2026, mo: 11, d: 18, h: 9, mi: 0, to: [] }); ok(!r.ok && r.field === 'to', 'no destination');
r = TZ.utcToLocal({ y: 2031, mo: 11, d: 18, h: 9, mi: 0, to: ['London'], nowSec: NOW }); ok(r.warnings.some(function (w) { return w.code === 'future'; }), 'future warning');
r = TZ.utcToLocal({ y: 1950, mo: 1, d: 1, h: 0, mi: 0, to: ['London'], nowSec: NOW }); ok(r.warnings.some(function (w) { return w.code === 'past'; }), 'past warning');
/* B. local to UTC (CEO test table) */
r = TZ.localToUtc({ y: 2026, mo: 11, d: 18, h: 15, mi: 0, from: 'Asia/Kolkata', to: ['UTC'], nowSec: NOW }); eq(r.status, 'ok', 'India 15:00 status'); eq(r.report.info.iso, '2026-11-18T09:30:00Z', 'India 15:00 is 09:30 UTC');
r = TZ.localToUtc({ y: 2026, mo: 11, d: 18, h: 15, mi: 0, from: 'Asia/Kolkata', to: ['Asia/Kolkata'], nowSec: NOW }); eq(hm(r.report.dests[0].local), '15:00', 'same zone returns the same local time'); eq(r.report.sourceInfo.iso, '2026-11-18T15:00:00+05:30', 'source ISO');
r = TZ.localToUtc({ y: 2026, mo: 11, d: 18, h: 20, mi: 0, from: 'Pacific/Honolulu', to: ['Pacific/Kiritimati', 'UTC'], nowSec: NOW }); eq(r.report.dests[0].iso, '2026-11-19T20:00:00+14:00', 'Honolulu to Kiritimati next day'); eq(r.report.info.iso, '2026-11-19T06:00:00Z', 'UTC date is the 19th');
r = TZ.localToUtc({ y: 2026, mo: 3, d: 8, h: 2, mi: 30, from: 'America/New_York', to: ['UTC'], nowSec: NOW }); eq(r.status, 'gap', 'spring gap'); ok(r.warnings[0].code === 'gap' && r.alternatives.length === 2, 'gap warning and two choices');
eq(r.alternatives[0].report.info.iso, '2026-03-08T06:30:00Z', 'gap early choice'); eq(r.alternatives[1].report.info.iso, '2026-03-08T07:30:00Z', 'gap late choice');
r = TZ.localToUtc({ y: 2026, mo: 3, d: 8, h: 2, mi: 30, from: 'America/New_York', to: ['UTC'], policy: 'late', nowSec: NOW }); eq(r.status, 'ok', 'gap resolved'); eq(r.warnings[0].code, 'skipped', 'skipped note'); eq(r.report.sourceInfo.iso, '2026-03-08T03:30:00-04:00', 'moved forward to 03:30 EDT');
r = TZ.localToUtc({ y: 2026, mo: 11, d: 1, h: 1, mi: 30, from: 'America/New_York', to: ['UTC'], nowSec: NOW }); eq(r.status, 'ambiguous', 'autumn overlap'); eq(r.alternatives[0].report.info.iso, '2026-11-01T05:30:00Z', 'first occurrence EDT'); eq(r.alternatives[1].report.info.iso, '2026-11-01T06:30:00Z', 'second occurrence EST');
r = TZ.localToUtc({ y: 2026, mo: 11, d: 18, h: 15, mi: 0, from: 'Nowhere', to: ['UTC'] }); ok(!r.ok && r.field === 'from', 'unknown source');
r = TZ.localToUtc({ y: 2026, mo: 11, d: 18, h: 15, mi: 0, from: 'Asia/Kolkata', to: ['Asia/Kathmandu'], nowSec: NOW }); eq(hm(r.report.dests[0].local), '15:15', 'non-integer offset keeps 15-minute precision');
/* Unix */
function pu(s, u) { var p = TZ.parseUnix(s, u); return p.ok ? p.utcSec + '.' + p.ms + p.unit : 'ERR'; }
eq(pu('1794994200'), '1794994200.0s', 'seconds auto'); eq(pu('1794994200000'), '1794994200.0ms', 'milliseconds auto'); eq(pu('1794994200.5', 's'), '1794994200.500s', 'fractional seconds');
eq(pu('0'), '0.0s', 'epoch'); eq(pu('-1'), '-1.0s', 'one second before the epoch'); eq(pu('-1', 'ms'), '-1.999ms', 'negative milliseconds'); eq(pu('99999999999'), 'ERR', '99999999999 is below the millisecond cut-off so it is read as seconds and is out of range');
eq(pu('abc'), 'ERR', 'text rejected'); eq(pu(''), 'ERR', 'empty rejected'); eq(pu('1e9'), 'ERR', 'exponent rejected'); eq(pu('5000000000'), 'ERR', 'year 2128 rejected'); eq(pu('-2208988801'), 'ERR', 'before 1900 rejected');
eq(TZ.instantInfo(1794994200, 123).iso, '2026-11-18T09:30:00.123Z', 'ISO with milliseconds'); eq(TZ.instantInfo(1794994200, 123).unixMs, 1794994200123, 'unix ms with fraction');
/* ISO */
function pi(s) { var p = TZ.parseIso(s); return p.ok ? p.utcSec + '.' + p.ms : 'ERR'; }
eq(pi('2026-11-18T15:00:00+05:30'), '1794994200.0', 'ISO with +05:30'); eq(pi('2026-11-18T09:30:00Z'), '1794994200.0', 'ISO with Z'); eq(pi('2026-11-18 09:30Z'), '1794994200.0', 'space separator and no seconds'); eq(pi('2026-11-18T09:30:00.250Z'), '1794994200.250', 'milliseconds');
eq(pi('2026-11-18T04:30:00-05:00'), '1794994200.0', 'negative offset'); eq(pi('2026-11-18T15:00+0530'), '1794994200.0', 'compact offset'); eq(pi('2026-11-18T15:00+05'), '1794996000.0', 'hour-only offset (15:00 at +05:00 is 10:00 UTC)');
eq(pi('2026-11-18T09:30:00'), 'ERR', 'no zone is not guessed'); eq(pi('2026-11-18'), 'ERR', 'date only rejected'); eq(pi('2026-13-18T09:30:00Z'), 'ERR', 'month 13'); eq(pi('2026-02-30T09:30:00Z'), 'ERR', '30 Feb'); eq(pi('2026-11-18T25:00:00Z'), 'ERR', 'hour 25'); eq(pi('2026-11-18T09:30:00+25:00'), 'ERR', 'offset 25 hours'); eq(pi('hello'), 'ERR', 'text');
ok(/no time zone/.test(TZ.parseIso('2026-11-18T09:30:00').error), 'message explains the missing zone');
/* round trip: ISO with offset -> instant -> same place gives the same text */
var rt = TZ.parseIso('2026-07-17T13:45:10+01:00'); r = TZ.instantReport(rt.utcSec, 0, ['Europe/London'], NOW); eq(r.dests[0].iso, '2026-07-17T13:45:10+01:00', 'ISO round trip in London (BST)');

/* ---------- Part B ---------- */
var V = JSON.parse(fs.readFileSync(path.join(__dirname, 'timezone_utc_vectors.json'), 'utf8')), bad = 0, dstChecked = 0;
var negDst = { 'Europe/Dublin': 1, 'Africa/Casablanca': 1 };
V.instants.forEach(function (v) {
  var rep = TZ.instantReport(v[1], v[2], [v[0]], NOW), d = rep.dests[0], good = rep.ok && rep.info.iso === v[3] && d.iso === v[4] && d.offSec === v[5] && d.dayShift === v[7];
  if (good && !negDst[v[0]]) { if (d.dst === 'dst') { dstChecked++; good = v[6] !== 0; } else if (d.dst === 'std') { dstChecked++; good = v[6] === 0; } }
  if (!good) { bad++; if (bad < 6) console.log('  instant mismatch', v, rep.info && rep.info.iso, d && d.iso, d && d.offSec, d && d.dayShift, d && d.dst); }
});
ok(bad === 0, 'instants, ISO strings, offsets, day shift and DST flag vs Python (' + V.instants.length + ', ' + dstChecked + ' DST flags)', bad + ' mismatches');
bad = 0;
V.isos.forEach(function (v) { var p = TZ.parseIso(v[0]); if (!p.ok || p.utcSec !== v[1] || p.ms !== v[2]) { bad++; if (bad < 6) console.log('  ISO mismatch', v, JSON.stringify(p)); } });
ok(bad === 0, 'ISO 8601 parsing vs Python datetime (' + V.isos.length + ')', bad + ' mismatches');
bad = 0;
V.unix.forEach(function (v) { var p = TZ.parseUnix(v[0], v[1]); if (!p.ok || p.utcSec !== v[2] || p.ms !== v[3]) { bad++; if (bad < 6) console.log('  Unix mismatch', v, JSON.stringify(p)); } });
ok(bad === 0, 'Unix timestamp parsing vs Python (' + V.unix.length + ')', bad + ' mismatches');
console.log('vectors: ' + V.generator + ' ' + V.tzdata);
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
