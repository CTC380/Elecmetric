/* Meeting planner and ICS tests. Run: node tests/timezone_planner_test.js  (after node tests/timezone_test.js)
   Part A hand-worked cases. Part B fuzz: every "perfect" slot is re-checked from first principles with the independent
   Python vectors' zoneinfo is not needed here because offsets were verified in timezone_test.js; the check below re-derives local times from UTC.
   Part C writes tests/ics_samples/*.ics for tests/verify_ics.py (python-dateutil reads the VTIMEZONE and must give the same UTC instant). */
'use strict';
var fs = require('fs'), path = require('path'), TZ = require(path.join(__dirname, '..', 'tools', 'timezone_engine.js'));
var pass = 0, fail = 0;
function ok(c, n, x) { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x ? '  ' + x : '')); } }
function eq(a, b, n) { ok(a === b, n, 'got ' + JSON.stringify(a) + ' expected ' + JSON.stringify(b)); }
var MF = TZ.DAYSETS['mon-fri'];
function plan(y, mo, d, ps, dur, step, extra) {
  return TZ.planMeeting(Object.assign({ y: y, mo: mo, d: d, organiser: ps[0][0], duration: dur || 60, step: step || 30, limit: 8,
    participants: ps.map(function (p) { return { zone: p[0], startMin: p[1] * 60, endMin: p[2] * 60, days: p[3] || MF }; }) }, extra || {}));
}
function hm(sec, off) { return TZ.fmtTime(TZ.secToFields(sec + off), false, false); }
var r;
/* A1 India + London, winter: overlap UTC 09:00-12:30, India starts 14:30..17:00 */
r = plan(2026, 11, 18, [['New Delhi', 9, 18], ['London', 9, 17]]);
eq(r.perfectCount, 6, 'winter perfect count'); eq(r.windows.length, 1, 'one window');
eq(hm(r.windows[0].first, 19800), '14:30', 'winter first start IST'); eq(hm(r.windows[0].last, 19800), '17:00', 'winter last start IST');
eq(TZ.fmtTime(r.windows[0].firstRows[1].localStart, false, false), '09:00', 'London local at earliest'); eq(TZ.fmtTime(r.windows[0].lastRows[1].localEnd, false, false), '12:30', 'London end at latest');
ok(r.slots[0].perfect && r.slots[0].rows.every(function (x) { return x.status === 'ok'; }), 'top slot is perfect');
/* A2 summer (Friday 17 July 2026): London BST, overlap UTC 08:00-12:30, India starts 13:30..17:00 */
r = plan(2026, 7, 17, [['New Delhi', 9, 18], ['London', 9, 17]]);
eq(hm(r.windows[0].first, 19800), '13:30', 'summer first start IST'); eq(hm(r.windows[0].last, 19800), '17:00', 'summer last start IST'); eq(r.perfectCount, 8, 'summer perfect count');
/* A3 Saturday: nobody works */
r = plan(2026, 11, 21, [['New Delhi', 9, 18], ['London', 9, 17]]);
eq(r.perfectCount, 0, 'Saturday has no perfect slot'); ok(r.warnings.some(function (w) { return w.code === 'noslot'; }), 'noslot warning'); ok(r.warnings.some(function (w) { return w.code === 'offday'; }), 'offday warning');
ok(r.slots[0].rows[0].status === 'offday' && r.slots[0].rows[0].weekend, 'Saturday in New Delhi is marked off day and weekend');
/* A4 four cities: no perfect slot, best compromise has 300 minutes outside in total */
r = plan(2026, 11, 18, [['New Delhi', 9, 18], ['London', 9, 17], ['New York', 9, 17], ['Singapore', 9, 18]]);
eq(r.perfectCount, 0, 'four cities no perfect slot'); eq(r.slots[0].score, 300, 'best compromise 300 minutes outside');
/* A5 Middle East working week (Sun-Thu): Dubai on a Friday is off, Sunday is on */
r = plan(2026, 11, 20, [['Dubai', 9, 18, TZ.DAYSETS['sun-thu']], ['London', 9, 17]]); eq(r.perfectCount, 0, 'Friday in Dubai with Sun-Thu week');
r = plan(2026, 11, 22, [['Dubai', 9, 18, TZ.DAYSETS['sun-thu']], ['London', 9, 17, TZ.DAYSETS['all']]]); ok(r.perfectCount > 0, 'Sunday works for Dubai Sun-Thu with London every day');
/* A6 duration longer than the shared window */
r = plan(2026, 11, 18, [['New Delhi', 9, 18], ['London', 9, 17]], 240); eq(r.perfectCount, 0, '4-hour meeting does not fit a 3.5-hour overlap');
r = plan(2026, 11, 18, [['New Delhi', 9, 18], ['London', 9, 17]], 210); eq(r.perfectCount, 1, '3.5-hour meeting fits exactly once');
/* A7 date line: Auckland is a day ahead of New York, so a Monday in Auckland is a Sunday in New York */
r = plan(2026, 11, 16, [['Auckland', 9, 17], ['New York', 9, 17]]); eq(r.perfectCount, 0, 'Auckland Monday vs New York Sunday');
/* A8 DST warnings: London clocks went back 25 Oct 2026, New York 1 Nov 2026 */
r = plan(2026, 10, 28, [['London', 9, 17], ['New York', 9, 17]]);
ok(r.warnings.some(function (w) { return w.code === 'dst' && /London/.test(w.text) && /25 October 2026/.test(w.text); }), 'London change reported');
ok(r.warnings.some(function (w) { return w.code === 'dst' && /New York/.test(w.text) && /1 November 2026/.test(w.text); }), 'New York change reported');
r = plan(2026, 11, 18, [['London', 9, 17], ['New York', 9, 17]]); ok(!r.warnings.some(function (w) { return w.code === 'dst'; }), 'no DST warning in mid November');
/* A9 meeting on a clock-change day: 8 March 2026 New York has a 23-hour day */
r = plan(2026, 3, 8, [['New York', 9, 17, TZ.DAYSETS.all], ['London', 9, 17, TZ.DAYSETS.all]]); ok(r.ok && r.searched === 46, '23-hour day searched correctly', 'searched ' + r.searched);
r = plan(2026, 11, 1, [['New York', 9, 17, TZ.DAYSETS.all], ['London', 9, 17, TZ.DAYSETS.all]]); ok(r.ok && r.searched === 50, '25-hour day searched correctly', 'searched ' + r.searched);
/* A10 validation */
r = TZ.planMeeting({ y: 2026, mo: 11, d: 18, organiser: 'London', duration: 60, step: 30, participants: [{ zone: 'London', startMin: 540, endMin: 1020, days: MF }] }); ok(!r.ok && /at least 2/.test(r.error), 'needs 2 participants');
r = plan(2026, 11, 18, [['London', 17, 9], ['Paris', 9, 17]]); ok(!r.ok && r.field === 'hours', 'end before start rejected');
r = plan(2026, 11, 18, [['London', 9, 17], ['Nowhere', 9, 17]]); ok(!r.ok && r.field === 'participant' && r.index === 1, 'unknown participant');
r = plan(2026, 11, 18, [['London', 9, 17], ['Paris', 9, 17, []]]); ok(!r.ok && r.field === 'days', 'no working days rejected');
r = plan(2026, 11, 31, [['London', 9, 17], ['Paris', 9, 17]]); ok(!r.ok && r.field === 'date', 'invalid date');
r = plan(2026, 11, 18, [['London', 9, 17], ['Paris', 9, 17]], 3); ok(!r.ok && r.field === 'duration', 'duration too short');
/* A11 report */
r = plan(2026, 11, 18, [['New Delhi', 9, 18], ['London', 9, 17]]); var rep = TZ.slotReport(r, r.slots[0], 'Weekly sync', false);
ok(/Weekly sync \(1 hour\)/.test(rep) && /New Delhi: Wednesday 18 November 2026, 14:30 to 15:30 IST/.test(rep) && /London: Wednesday 18 November 2026, 09:00 to 10:00 GMT/.test(rep) && /UTC: 18 November 2026, 09:00 to 10:00/.test(rep), 'slot report text', rep);

/* ---------- Part B: fuzz, re-derive every perfect slot from UTC ---------- */
var zones = ['Asia/Kolkata', 'Europe/London', 'America/New_York', 'Asia/Singapore', 'Australia/Sydney', 'Asia/Dubai', 'Pacific/Auckland', 'America/Los_Angeles', 'Asia/Kathmandu', 'Europe/Berlin', 'Pacific/Honolulu', 'Africa/Johannesburg'];
var seed = 12345; function rnd(n) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; }
var checked = 0, bad = 0, fuzzPerfect = 0;
for (var it = 0; it < 150; it++) {
  var n = 2 + rnd(3), ps = [], used = {};
  while (ps.length < n) { var z = zones[rnd(zones.length)]; if (used[z]) continue; used[z] = 1; var s = 6 + rnd(5), e = s + 6 + rnd(5); ps.push([z, s, e, [MF, TZ.DAYSETS['sun-thu'], TZ.DAYSETS.all][rnd(3)]]); }
  var y = 2026 + rnd(2), mo = 1 + rnd(12), d = 1 + rnd(28), dur = [30, 60, 90][rnd(3)];
  var pl = plan(y, mo, d, ps, dur, 30);
  if (!pl.ok) { bad++; console.log('  plan error', pl.error); continue; }
  pl.slots.concat(pl.windows.map(function (w) { return { utcSec: w.first, rows: w.firstRows, perfect: true }; })).forEach(function (sl) {
    if (!sl.perfect) return; fuzzPerfect++;
    ps.forEach(function (p, i) {
      var off = TZ.describe(p[0], sl.utcSec).offSec, offE = TZ.describe(p[0], sl.utcSec + dur * 60).offSec, ls = TZ.secToFields(sl.utcSec + off), le = TZ.secToFields(sl.utcSec + dur * 60 + offE);
      var sm = ls.h * 60 + ls.mi, em = le.h * 60 + le.mi;
      var good = p[3].indexOf(ls.wd) >= 0 && ls.d === le.d && sm >= p[1] * 60 && em <= p[2] * 60;
      checked++; if (!good) { bad++; console.log('  fuzz mismatch', p, ls, le); }
    });
  });
  /* no better slot is missed: brute force at the same step must agree on the perfect count */
  var cnt = 0, t0 = TZ.resolveLocal(ps[0][0], y, mo, d, 0, 0, 0, 'late').utcSec;
  for (var k = 0; k < 48; k++) {
    var tt = t0 + k * 1800, fl = TZ.secToFields(tt + TZ.offsetSec(ps[0][0], tt)); if (fl.d !== d) break;
    var all = ps.every(function (p) {
      var o1 = TZ.offsetSec(p[0], tt), o2 = TZ.offsetSec(p[0], tt + dur * 60), a = TZ.secToFields(tt + o1), b = TZ.secToFields(tt + dur * 60 + o2);
      return p[3].indexOf(a.wd) >= 0 && a.d === b.d && a.h * 60 + a.mi >= p[1] * 60 && b.h * 60 + b.mi <= p[2] * 60;
    });
    if (all) cnt++;
  }
  if (cnt !== pl.perfectCount) { bad++; console.log('  count mismatch', cnt, pl.perfectCount, JSON.stringify(ps), y, mo, d); }
}
ok(bad === 0, 'planner fuzz (' + checked + ' participant checks, ' + fuzzPerfect + ' perfect slots)', bad + ' problems');
ok(fuzzPerfect > 30, 'fuzz exercised enough perfect slots', String(fuzzPerfect));

/* ---------- Part C: ICS ---------- */
var out = path.join(__dirname, 'ics_samples'); fs.mkdirSync(out, { recursive: true });
var cases = [['Asia/Kolkata', 2026, 11, 18, 14, 30], ['Europe/London', 2026, 11, 18, 9, 0], ['America/New_York', 2026, 3, 9, 10, 0], ['America/New_York', 2026, 10, 30, 10, 0], ['Europe/London', 2026, 10, 24, 12, 0],
  ['Australia/Sydney', 2026, 10, 3, 9, 0], ['Australia/Lord_Howe', 2026, 4, 5, 9, 0], ['Asia/Kathmandu', 2027, 1, 5, 9, 0], ['Pacific/Kiritimati', 2026, 6, 1, 9, 0], ['UTC', 2026, 12, 1, 9, 0], ['Africa/Casablanca', 2026, 2, 20, 12, 0], ['America/St_Johns', 2026, 3, 8, 12, 0]], manifest = [];
cases.forEach(function (c, i) {
  var u = TZ.resolveLocal(c[0], c[1], c[2], c[3], c[4], c[5], 0, 'late').utcSec, res = TZ.buildIcs({ title: 'Project, review; "Q4"', utcSec: u, duration: 90, zone: c[0], description: 'Line one\nLine two, with comma; and a very long line that must be folded at seventy-five octets because the standard says so ' + 'x'.repeat(120), nowSec: TZ.fieldsToSec(2026, 12, 2, 0, 0, 0) });
  ok(res.ok, 'ics built ' + c[0]);
  var txt = res.text; fs.writeFileSync(path.join(out, 'case' + (i < 10 ? '0' : '') + i + '.ics'), txt);
  manifest.push({ file: 'case' + (i < 10 ? '0' : '') + i + '.ics', zone: c[0], utc: u, duration: 90 });
  ok(txt.split('\r\n').every(function (l) { return Buffer.byteLength(l, 'utf8') <= 75; }), 'ics lines <= 75 octets ' + c[0]);
  ok(/^BEGIN:VCALENDAR\r\n/.test(txt) && /END:VCALENDAR\r\n$/.test(txt) && /BEGIN:VTIMEZONE/.test(txt) && /TZID:/.test(txt), 'ics structure ' + c[0]);
  ok(/SUMMARY:Project\\, review\\; "Q4"/.test(txt.replace(/\r\n /g, '')), 'ics escaping ' + c[0]);
});
var one = TZ.buildIcs({ title: 'Sync', utcSec: TZ.fieldsToSec(2026, 11, 18, 9, 0, 0), duration: 60, zone: 'Asia/Kolkata', nowSec: TZ.fieldsToSec(2026, 12, 2, 0, 0, 0) }).text;
ok(/DTSTART;TZID=Asia\/Kolkata:20261118T143000\r\n/.test(one) && /DTEND;TZID=Asia\/Kolkata:20261118T153000\r\n/.test(one) && /TZOFFSETTO:\+0530/.test(one) && /DTSTAMP:20261202T000000Z/.test(one), 'India ics fields', one);
ok(!TZ.buildIcs({ title: 'x', utcSec: 0, duration: 30, zone: 'Nope/Nope' }).ok, 'ics rejects unknown zone');
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest));
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
