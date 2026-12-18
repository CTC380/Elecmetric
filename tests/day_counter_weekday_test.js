/* Build-time verification for Day Counter Mode 05 (weekday and weekend analysis). Run: node tests/day_counter_weekday_test.js */
var D = require('../tools/date_engine.js'), C = require('../tools/day_counter_engine.js');
var pass = 0, fail = 0;
function eq(n, g, w) { if (JSON.stringify(g) === JSON.stringify(w)) pass++; else { fail++; console.log('FAIL ' + n + ': got ' + JSON.stringify(g) + ' want ' + JSON.stringify(w)); } }
function dt(y, m, d) { return { y: y, m: m, d: d }; }
function an(s, e, wk) { return C.weekdayAnalysis({ start: s, end: e, weekend: wk }); }
/* CEO: a 30-day period holds four complete weeks plus two days that depend on the starting weekday (1 Jan 2026 is a Thursday) */
var a = an(dt(2026, 1, 1), dt(2026, 1, 31));
eq('30 days', a.exclusive.days, 30); eq('4 weeks + 2', [a.exclusive.weeks, a.exclusive.remainder], [4, 2]); eq('extras are Thu, Fri', a.exclusive.extraWeekdays, [4, 5]);
eq('counts Sun..Sat', a.exclusive.counts, [4, 4, 4, 4, 5, 5, 4]); eq('weekend 8, weekdays 22', [a.exclusive.weekendDays, a.exclusive.weekdays], [8, 22]);
eq('first/last weekday exclusive (Thu 1 Jan to Fri 30 Jan)', [a.exclusive.first, a.exclusive.last], [4, 5]); eq('first/last weekday inclusive (to Sat 31 Jan)', [a.inclusive.first, a.inclusive.last], [4, 6]);
eq('inclusive adds the end date (Sat 31 Jan)', a.inclusive.counts, [4, 4, 4, 4, 5, 5, 5]);
/* all seven starting weekdays for a 30-day period: the two extra weekdays are the start weekday and the next one */
for (var k = 0; k < 7; k++) { var s0 = D.toDays(2026, 1, 4) + k; var r = C.weekdayAnalysis({ start: D.fromDays(s0), end: D.fromDays(s0 + 30) }); eq('extras start wd ' + k, r.exclusive.extraWeekdays, [k, (k + 1) % 7]); eq('30-day totals start wd ' + k, r.exclusive.counts.reduce(function (x, y) { return x + y; }, 0), 30); }
/* same date */
a = an(dt(2026, 1, 1), dt(2026, 1, 1)); eq('same date exclusive empty', [a.exclusive.days, a.exclusive.first, a.exclusive.counts.join('')], [0, null, '0000000']); eq('same date inclusive one day', [a.inclusive.days, a.inclusive.first, a.inclusive.last], [1, 4, 4]);
/* reverse */
a = an(dt(2026, 1, 31), dt(2026, 1, 1)); eq('reverse flagged', a.reversed, true); eq('reverse same counts', a.exclusive.counts, [4, 4, 4, 4, 5, 5, 4]);
/* date info */
a = an(dt(2024, 12, 31), dt(2025, 1, 1)); eq('leap flag', [a.startInfo.leap, a.endInfo.leap], [true, false]); eq('day of year 31 Dec 2024', [a.startInfo.dayOfYear, a.startInfo.yearDays, a.startInfo.daysLeft], [366, 366, 0]);
eq('ISO week 31 Dec 2024 is week 1 of 2025', [a.startInfo.iso.week, a.startInfo.iso.year], [1, 2025]); eq('ISO 1 Jan 2025', [a.endInfo.iso.week, a.endInfo.iso.year], [1, 2025]);
a = an(dt(2026, 1, 1), dt(2026, 1, 2)); eq('ISO 1 Jan 2026 week 1', [a.startInfo.iso.week, a.startInfo.iso.year], [1, 2026]);
a = an(dt(2027, 1, 1), dt(2027, 1, 2)); eq('ISO 1 Jan 2027 is week 53 of 2026', [a.startInfo.iso.week, a.startInfo.iso.year], [53, 2026]);
/* custom weekend */
a = an(dt(2026, 1, 4), dt(2026, 1, 11), [5, 6]); eq('Fri-Sat weekend one full week', [a.exclusive.weekendDays, a.exclusive.weekdays], [2, 5]);
eq('invalid', an(dt(2026, 2, 30), dt(2026, 3, 1)).ok, false); eq('all weekend rejected', an(dt(2026, 1, 1), dt(2026, 1, 5), [0, 1, 2, 3, 4, 5, 6]).ok, false);
/* brute force */
var seed = 99; function rnd(n) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; }
var wkl = [[0, 6], [5, 6], [6], [0], [1, 3, 5]], bad = 0, t;
for (t = 0; t < 8000; t++) {
  var s1 = D.toDays(1950, 1, 1) + rnd(40000), e1 = s1 + (rnd(4) === 0 ? -rnd(2000) : rnd(2000)), w = wkl[rnd(wkl.length)];
  var g = C.weekdayAnalysis({ start: D.fromDays(s1), end: D.fromDays(e1), weekend: w }), lo = Math.min(s1, e1), hi = Math.max(s1, e1);
  [false, true].forEach(function (inc) {
    var cnt = [0, 0, 0, 0, 0, 0, 0], d, x = inc ? g.inclusive : g.exclusive;
    for (d = lo; d <= (inc ? hi : hi - 1); d++) cnt[D.weekday(d)]++;
    var we = 0; w.forEach(function (q) { we += cnt[q]; });
    var tot = cnt.reduce(function (p, q) { return p + q; }, 0);
    if (JSON.stringify(cnt) !== JSON.stringify(x.counts) || x.weekendDays !== we || x.weekdays !== tot - we || x.days !== tot) bad++;
    /* every weekday has floor(n/7) occurrences, plus one if it is among the extra days */
    var q2; for (q2 = 0; q2 < 7; q2++) if (x.counts[q2] !== x.weeks + (x.extraWeekdays.indexOf(q2) >= 0 ? 1 : 0)) bad++;
  });
}
eq('brute-force mismatches over 8000 random cases', bad, 0);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
