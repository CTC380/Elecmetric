/* Build-time verification for Day Counter Mode 02 (add / subtract days). Run: node tests/day_counter_add_test.js */
var D = require('../tools/date_engine.js'), C = require('../tools/day_counter_engine.js');
var pass = 0, fail = 0;
function eq(n, g, w) { if (JSON.stringify(g) === JSON.stringify(w)) pass++; else { fail++; console.log('FAIL ' + n + ': got ' + JSON.stringify(g) + ' want ' + JSON.stringify(w)); } }
function dt(y, m, d) { return { y: y, m: m, d: d }; }
function hd(y, m, d) { return { days: D.toDays(y, m, d), name: '' }; }
function add(s, n, sign, mode, o) { o = o || {}; return C.addDays({ start: s, n: n, sign: sign, mode: mode, weekend: o.weekend, holidays: o.holidays }); }
function ymd(r) { return [r.date.y, r.date.m, r.date.d]; }
var m23 = dt(2026, 11, 23);
eq('+7 cal', ymd(add(m23, 7, 1, 'cal')), [2026, 11, 30]);
eq('+7 bd', ymd(add(m23, 7, 1, 'work')), [2026, 12, 2]);
eq('-7 cal', ymd(add(m23, 7, -1, 'cal')), [2026, 11, 16]);
eq('-7 bd', ymd(add(m23, 7, -1, 'work')), [2026, 11, 12]);
eq('zero days returns start', ymd(add(m23, 0, 1, 'work')), [2026, 11, 23]);
eq('+7 bd weekend skipped', add(m23, 7, 1, 'work').weekendSkipped, 2);
eq('+7 bd traversed', add(m23, 7, 1, 'work').traversed, 9);
eq('+7 bd weekday Wed', add(m23, 7, 1, 'work').weekday, 3);
eq('5 bd from Friday is next Friday', ymd(add(dt(2026, 11, 20), 5, 1, 'work')), [2026, 11, 27]);
eq('1 bd from Friday is Monday', ymd(add(dt(2026, 11, 20), 1, 1, 'work')), [2026, 11, 23]);
eq('1 bd back from Monday is Friday', ymd(add(m23, 1, -1, 'work')), [2026, 11, 20]);
/* holidays */
var h = add(m23, 7, 1, 'work', { holidays: [hd(2026, 11, 25)] }); eq('weekday holiday pushes one day', ymd(h), [2026, 12, 3]); eq('holiday skipped', h.holidaysSkipped, 1);
h = add(m23, 7, 1, 'work', { holidays: [hd(2026, 11, 28)] }); eq('Saturday holiday no effect', ymd(h), [2026, 12, 2]); eq('Saturday holiday on weekend', h.holidaysOnWeekend, 1);
h = add(m23, 7, 1, 'work', { holidays: [hd(2026, 11, 25), hd(2026, 11, 25)] }); eq('duplicate holiday once', ymd(h), [2026, 12, 3]); eq('duplicates reported', h.holidaysDuplicates, 1);
h = add(m23, 3, 1, 'cal', { holidays: [hd(2026, 11, 25)] }); eq('calendar days ignore holidays', ymd(h), [2026, 11, 26]); eq('calendar mode reports holiday passed', h.holidaysSkipped, 1);
/* custom weekend: Friday-Saturday -> Sunday..Thursday working. Thu 26 Nov 2026 + 1 bd = Sun 29 Nov */
eq('Fri-Sat weekend', ymd(add(dt(2026, 11, 26), 1, 1, 'work', { weekend: [5, 6] })), [2026, 11, 29]);
/* leap years and month ends */
eq('28 Feb 2024 +2 cal', ymd(add(dt(2024, 2, 28), 2, 1, 'cal')), [2024, 3, 1]);
eq('28 Feb 2025 +2 cal', ymd(add(dt(2025, 2, 28), 2, 1, 'cal')), [2025, 3, 2]);
eq('+365 from 1 Jan 2024 (leap)', ymd(add(dt(2024, 1, 1), 365, 1, 'cal')), [2024, 12, 31]);
eq('+366 from 1 Jan 2024', ymd(add(dt(2024, 1, 1), 366, 1, 'cal')), [2025, 1, 1]);
eq('year-end', ymd(add(dt(2026, 12, 31), 1, 1, 'cal')), [2027, 1, 1]);
eq('century 1900 not leap', ymd(add(dt(1900, 2, 28), 1, 1, 'cal')), [1900, 3, 1]);
eq('century 2000 leap', ymd(add(dt(2000, 2, 28), 1, 1, 'cal')), [2000, 2, 29]);
/* fields */
var f = add(dt(2026, 1, 1), 30, 1, 'cal'); eq('day of year', f.dayOfYear, 31); eq('iso week', [f.iso.week, f.iso.year], [5, 2026]);
eq('invalid start', add(dt(2026, 2, 31), 1, 1, 'cal').ok, false); eq('negative n rejected', add(m23, -1, 1, 'cal').ok, false); eq('fraction rejected', add(m23, 1.5, 1, 'cal').ok, false);
eq('out of range', add(dt(9999, 12, 30), 5, 1, 'cal').ok, false); eq('out of range bd', add(dt(1, 1, 3), 5, -1, 'work').ok, false);
eq('all weekend rejected', add(m23, 1, 1, 'work', { weekend: [0, 1, 2, 3, 4, 5, 6] }).ok, false);
/* brute force: step day by day */
var seed = 777; function rnd(k) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % k; }
var wk = [[0, 6], [5, 6], [6], [0], [2, 4, 6]], bad = 0, t;
for (t = 0; t < 15000; t++) {
  var s0 = D.toDays(1995, 1, 1) + rnd(12000), n = rnd(400), sg = rnd(2) ? 1 : -1, w = wk[rnd(wk.length)], hl = [], q;
  for (q = rnd(10); q > 0; q--) hl.push(s0 + sg * rnd(500));
  var set = {}; hl.forEach(function (x) { set[x] = 1; });
  var r = s0, left = n; while (left > 0) { r += sg; if (w.indexOf(D.weekday(r)) < 0 && !set[r]) left--; }
  var g = C.addDays({ start: D.fromDays(s0), n: n, sign: sg, mode: 'work', weekend: w, holidays: hl });
  if (g.result !== r) bad++;
  var a = sg > 0 ? s0 + 1 : r, b = sg > 0 ? r : s0 - 1, we = 0, hh = 0, d;
  for (d = a; d <= b; d++) if (w.indexOf(D.weekday(d)) >= 0) we++;
  Object.keys(set).forEach(function (k) { k = +k; if (k >= a && k <= b && w.indexOf(D.weekday(k)) < 0) hh++; });
  if (g.weekendSkipped !== we || g.holidaysSkipped !== hh || g.workingDaysPassed !== n) bad++;
  var gc = C.addDays({ start: D.fromDays(s0), n: n, sign: sg, mode: 'cal', weekend: w, holidays: hl }); if (gc.result !== s0 + sg * n) bad++;
}
eq('brute-force mismatches over 15000 random cases', bad, 0);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
