/* Build-time verification for the Day Counter engine (Mode 01). Run: node tests/day_counter_test.js */
var D = require('../tools/date_engine.js'), C = require('../tools/day_counter_engine.js');
var pass = 0, fail = 0;
function eq(name, got, want) { if (JSON.stringify(got) === JSON.stringify(want)) pass++; else { fail++; console.log('FAIL ' + name + ': got ' + JSON.stringify(got) + ' want ' + JSON.stringify(want)); } }
function dt(y, m, d) { return { y: y, m: m, d: d }; }
function hd(y, m, d, n) { return { days: D.toDays(y, m, d), name: n || '' }; }
function run(s, e, o) { o = o || {}; return C.dayCount({ start: s, end: e, weekend: o.weekend, holidays: o.holidays }); }

/* CEO document test table */
var r = run(dt(2026, 1, 1), dt(2026, 1, 1)); eq('same date exclusive', r.exclusive.days, 0); eq('same date inclusive', r.inclusive.days, 1);
r = run(dt(2026, 1, 1), dt(2026, 1, 5)); eq('1-5 Jan exclusive', r.exclusive.days, 4); eq('1-5 Jan inclusive', r.inclusive.days, 5);
eq('doc example weekdays excl', r.exclusive.weekdays, 2); eq('doc example weekend excl', r.exclusive.weekendDays, 2);
eq('doc example weekdays', [r.startWeekday, r.endWeekday], [4, 1]);
eq('28 Feb-1 Mar 2025', run(dt(2025, 2, 28), dt(2025, 3, 1)).exclusive.days, 1);
eq('28 Feb-1 Mar 2024', run(dt(2024, 2, 28), dt(2024, 3, 1)).exclusive.days, 2);
eq('1900 leap', D.isLeap(1900), false); eq('2000 leap', D.isLeap(2000), true); eq('2100 leap', D.isLeap(2100), false);
r = run(dt(2026, 2, 31), dt(2026, 3, 1)); eq('31 Feb invalid', r.ok, false);
r = run(dt(2026, 1, 1), dt(2026, 13, 1)); eq('month 13 invalid', r.ok, false);
/* weekend default and holiday rules: Mon 5 Jan 2026 .. Fri 16 Jan 2026 */
var a = run(dt(2026, 1, 5), dt(2026, 1, 16)); eq('two work weeks days', a.exclusive.days, 11); eq('weekdays excl (5..15)', a.exclusive.weekdays, 9); eq('weekend excl', a.exclusive.weekendDays, 2);
a = run(dt(2026, 1, 5), dt(2026, 1, 16), { holidays: [hd(2026, 1, 8)] }); eq('weekday holiday deducts one', a.exclusive.business, 8);
a = run(dt(2026, 1, 5), dt(2026, 1, 16), { holidays: [hd(2026, 1, 10)] }); eq('Saturday holiday no extra deduction', a.exclusive.business, 9); eq('Saturday holiday listed on weekend', a.exclusive.holidaysOnWeekend, 1);
a = run(dt(2026, 1, 5), dt(2026, 1, 16), { holidays: [hd(2026, 1, 8, 'A'), hd(2026, 1, 8, 'B'), hd(2026, 1, 8)] }); eq('duplicate holiday once', a.exclusive.business, 8); eq('duplicates reported', a.holidaysDuplicates, 2);
/* Sunday..Thursday working: week of Sun 4 Jan..Sat 10 Jan -> window 4..9 excl of end 10: Sun-Thu = 5 working, Fri = weekend */
a = run(dt(2026, 1, 4), dt(2026, 1, 10), { weekend: [5, 6] }); eq('Sun-Thu working week', a.exclusive.weekdays, 5); eq('Fri-Sat weekend days', a.exclusive.weekendDays, 1);
a = run(dt(2026, 1, 4), dt(2026, 1, 10), { weekend: [5, 6] }); eq('Fri-Sat inclusive weekend', a.inclusive.weekendDays, 2);
eq('all seven days weekend rejected', run(dt(2026, 1, 1), dt(2026, 1, 5), { weekend: [0, 1, 2, 3, 4, 5, 6] }).ok, false);
/* reverse ranges are normalised */
a = run(dt(2026, 1, 5), dt(2026, 1, 1)); eq('reverse flagged', a.reversed, true); eq('reverse days', a.exclusive.days, 4); eq('reverse lo/hi', [a.lo, a.hi], [D.toDays(2026, 1, 1), D.toDays(2026, 1, 5)]);
/* holiday crossing a year end, and consecutive holidays */
a = run(dt(2026, 12, 28), dt(2027, 1, 5), { holidays: [hd(2026, 12, 31), hd(2027, 1, 1), hd(2027, 1, 2)] });
eq('year-end span days', a.exclusive.days, 8); eq('year-end holidays in period', a.exclusive.holidaysInPeriod, 3); eq('year-end Sat holiday not deducted', a.exclusive.holidaysOnWorkdays, 2);
/* a holiday on the end date is outside the exclusive window but inside the inclusive one */
a = run(dt(2026, 1, 5), dt(2026, 1, 8), { holidays: [hd(2026, 1, 8)] }); eq('end-date holiday exclusive', a.exclusive.holidaysInPeriod, 0); eq('end-date holiday inclusive', a.inclusive.holidaysOnWorkdays, 1);
/* all seven starting weekdays: 7-day span always has 5 weekdays and 2 weekend days; 14 -> 10 and 4 */
for (var k = 0; k < 7; k++) { var s0 = D.toDays(2026, 1, 4) + k; a = C.dayCount({ start: D.fromDays(s0), end: D.fromDays(s0 + 7) }); eq('7-day span weekdays start wd ' + k, [a.exclusive.weekdays, a.exclusive.weekendDays], [5, 2]); a = C.dayCount({ start: D.fromDays(s0), end: D.fromDays(s0 + 14) }); eq('14-day span start wd ' + k, [a.exclusive.weekdays, a.exclusive.weekendDays], [10, 4]); }
/* ymd and weeks */
a = run(dt(2025, 1, 31), dt(2025, 3, 1)); eq('31 Jan-1 Mar ymd', [a.exclusive.ymd.y, a.exclusive.ymd.m, a.exclusive.ymd.d], [0, 1, 1]); eq('weeks', [a.exclusive.weeks, a.exclusive.weekRest], [4, 1]);
a = run(dt(2024, 2, 29), dt(2025, 2, 28)); eq('29 Feb anniversary', a.exclusive.ymd.y, 1);
a = run(dt(2026, 1, 1), dt(2026, 1, 31)); eq('30-day period: 4 weeks + 2 days', [a.exclusive.weeks, a.exclusive.weekRest], [4, 2]);

/* brute force: day-by-day count must match the engine for many random spans, weekends and holiday lists */
var seed = 12345; function rnd(n) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; }
var wkopts = [[0, 6], [5, 6], [6], [0], [1], [0, 1, 2], [2, 4, 6]], bad = 0, n;
for (n = 0; n < 20000; n++) {
  var base = D.toDays(1990, 1, 1) + rnd(14000), len = rnd(900), s1 = base, e1 = base + (rnd(5) === 0 ? -len : len), wk = wkopts[rnd(wkopts.length)];
  var hl = [], hc = rnd(12), q; for (q = 0; q < hc; q++) hl.push(Math.min(s1, e1) - 3 + rnd(Math.abs(len) + 8));
  if (hc > 3) hl.push(hl[0]);
  var got = C.dayCount({ start: D.fromDays(s1), end: D.fromDays(e1), weekend: wk, holidays: hl }), lo2 = Math.min(s1, e1), hi2 = Math.max(s1, e1);
  [false, true].forEach(function (inc) {
    var cal = 0, wend = 0, hw = 0, seen = {}, d;
    for (d = lo2; d <= (inc ? hi2 : hi2 - 1); d++) { cal++; if (wk.indexOf(D.weekday(d)) >= 0) wend++; }
    for (q = 0; q < hl.length; q++) { var h = hl[q]; if (!seen[h]) { seen[h] = 1; if (h >= lo2 && h <= (inc ? hi2 : hi2 - 1) && wk.indexOf(D.weekday(h)) < 0) hw++; } }
    var g = inc ? got.inclusive : got.exclusive;
    if (g.days !== cal || g.weekendDays !== wend || g.weekdays !== cal - wend || g.holidaysOnWorkdays !== hw || g.business !== cal - wend - hw) bad++;
  });
}
eq('brute-force mismatches over 20000 random cases', bad, 0);
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
