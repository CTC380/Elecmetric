/* Build-time verification for Day Counter Mode 03 (business days & working week). Run: node tests/day_counter_business_test.js */
var D = require('../tools/date_engine.js'), C = require('../tools/day_counter_engine.js');
var pass = 0, fail = 0;
function eq(n, g, w) { if (JSON.stringify(g) === JSON.stringify(w)) pass++; else { fail++; console.log('FAIL ' + n + ': got ' + JSON.stringify(g) + ' want ' + JSON.stringify(w)); } }
function dt(y, m, d) { return { y: y, m: m, d: d }; }
function hd(y, m, d) { return { days: D.toDays(y, m, d), name: '' }; }
function mb(s, e, inc, wk, h) { return C.monthlyBreakdown({ start: s, end: e, inclusive: inc, weekend: wk, holidays: h }); }
/* B = W - H on the CEO's two-week example (Mon 5 Jan .. Fri 16 Jan 2026) */
var a = C.dayCount({ start: dt(2026, 1, 5), end: dt(2026, 1, 16), holidays: [hd(2026, 1, 8)] }); eq('W', a.exclusive.weekdays, 9); eq('H', a.exclusive.holidaysOnWorkdays, 1); eq('B = W - H', a.exclusive.business, 8);
/* the five working-week presets over one full week, Sun 4 Jan .. Sat 10 Jan 2026 inclusive = 7 days */
var presets = { 'Mon-Fri': [0, 6], 'Sun-Thu': [5, 6], 'Sun-Fri': [6], 'Mon-Sat': [0], 'Wed-Sun': [1, 2] };
Object.keys(presets).forEach(function (k) { var r = C.dayCount({ start: dt(2026, 1, 4), end: dt(2026, 1, 10), weekend: presets[k] }); eq('working days per week ' + k, r.inclusive.business, 7 - presets[k].length); });
/* monthly breakdown agrees with the totals */
var m = mb(dt(2026, 1, 15), dt(2026, 4, 10), false, [0, 6], [hd(2026, 2, 17), hd(2026, 3, 8), hd(2026, 3, 8), hd(2026, 4, 3)]);
var t = C.dayCount({ start: dt(2026, 1, 15), end: dt(2026, 4, 10), holidays: [hd(2026, 2, 17), hd(2026, 3, 8), hd(2026, 4, 3)] });
eq('months', m.rows.length, 4); eq('total days', m.totals.days, t.exclusive.days); eq('total business', m.totals.business, t.exclusive.business); eq('total weekend', m.totals.weekendDays, t.exclusive.weekendDays); eq('total holidays', m.totals.holidaysOnWorkdays, t.exclusive.holidaysOnWorkdays);
eq('first month partial', m.rows[0].partial, true); eq('Feb 2026 full month', [m.rows[1].days, m.rows[1].weekendDays, m.rows[1].business], [28, 8, 19]);
eq('same date exclusive empty', mb(dt(2026, 1, 1), dt(2026, 1, 1), false).rows.length, 0); eq('same date inclusive', mb(dt(2026, 1, 1), dt(2026, 1, 1), true).totals.days, 1);
eq('reverse normalised', mb(dt(2026, 4, 10), dt(2026, 1, 15), false).totals.days, 85);
eq('invalid date', mb(dt(2026, 2, 30), dt(2026, 3, 1), false).ok, false); eq('all weekend', mb(dt(2026, 1, 1), dt(2026, 2, 1), false, [0, 1, 2, 3, 4, 5, 6]).ok, false);
/* year crossing */
var y = mb(dt(2026, 12, 20), dt(2027, 1, 10), true, [0, 6]); eq('year crossing months', [y.rows[0].m, y.rows[1].m, y.rows[1].y], [12, 1, 2027]);
/* add and subtract business days are inverse where the result is a working day */
var s0 = dt(2026, 11, 23), f = C.addDays({ start: s0, n: 7, sign: 1, mode: 'work' }), back = C.addDays({ start: f.date, n: 7, sign: -1, mode: 'work' }); eq('add then subtract returns start', [back.date.y, back.date.m, back.date.d], [2026, 11, 23]);
/* the number of business days between start and the add-result equals n (exclusive window start..result-1 plus the result day) */
var seed = 4242; function rnd(k) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % k; }
var wk = [[0, 6], [5, 6], [6], [0], [1, 3]], bad = 0, i;
for (i = 0; i < 6000; i++) {
  var s1 = D.toDays(2000, 1, 1) + rnd(9000), e1 = s1 + rnd(1200), w = wk[rnd(wk.length)], hl = [], q; for (q = rnd(15); q > 0; q--) hl.push(s1 + rnd(1300));
  var inc = rnd(2) === 1, got = mb(D.fromDays(s1), D.fromDays(e1), inc, w, hl), cnt = 0, d, set = {}; hl.forEach(function (x) { set[x] = 1; });
  for (d = s1; d <= (inc ? e1 : e1 - 1); d++) if (w.indexOf(D.weekday(d)) < 0 && !set[d]) cnt++;
  if (got.totals.business !== cnt) bad++;
  var one = C.dayCount({ start: D.fromDays(s1), end: D.fromDays(e1), weekend: w, holidays: hl }); if ((inc ? one.inclusive : one.exclusive).business !== cnt) bad++;
}
eq('brute-force mismatches over 6000 random cases', bad, 0);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
