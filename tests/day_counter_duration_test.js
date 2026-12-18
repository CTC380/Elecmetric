/* Build-time verification for Day Counter Mode 06 (calendar duration breakdown). Run: node tests/day_counter_duration_test.js */
var D = require('../tools/date_engine.js'), C = require('../tools/day_counter_engine.js');
var pass = 0, fail = 0;
function eq(n, g, w) { if (JSON.stringify(g) === JSON.stringify(w)) pass++; else { fail++; console.log('FAIL ' + n + ': got ' + JSON.stringify(g) + ' want ' + JSON.stringify(w)); } }
function dt(y, m, d) { return { y: y, m: m, d: d }; }
function du(s, e) { return C.durationBreakdown({ start: s, end: e }); }
function ymd(w) { return [w.ymd.y, w.ymd.m, w.ymd.d]; }
var a = du(dt(2026, 1, 1), dt(2026, 1, 5)); eq('4 days', a.exclusive.days, 4); eq('inclusive 5', a.inclusive.days, 5); eq('weeks', [a.exclusive.fullWeeks, a.exclusive.weekRest], [0, 4]); eq('ymd', ymd(a.exclusive), [0, 0, 4]);
eq('hours/min/sec for 4 days', [a.exclusive.hours, a.exclusive.minutes, a.exclusive.seconds], [96, 5760, 345600]);
eq('same date', [du(dt(2026, 1, 1), dt(2026, 1, 1)).exclusive.days, du(dt(2026, 1, 1), dt(2026, 1, 1)).inclusive.days], [0, 1]);
a = du(dt(2026, 1, 1), dt(2026, 12, 31)); eq('11 m 30 d', ymd(a.exclusive), [0, 11, 30]); eq('364 days = 52 weeks', [a.exclusive.days, a.exclusive.fullWeeks, a.exclusive.weekRest], [364, 52, 0]); eq('inclusive full year', ymd(a.inclusive), [1, 0, 0]);
/* month-end convention: 31 Jan + 1 month = 28 Feb (clamped), 1 Mar is one day later */
a = du(dt(2025, 1, 31), dt(2025, 3, 1)); eq('31 Jan to 1 Mar 2025', ymd(a.exclusive), [0, 1, 1]); eq('clamp flagged', a.exclusive.monthsClamped, true);
a = du(dt(2024, 1, 31), dt(2024, 3, 1)); eq('31 Jan to 1 Mar 2024 (leap)', ymd(a.exclusive), [0, 1, 1]); eq('anchor is 29 Feb 2024', D.fromDays(a.exclusive.monthsAnchor), dt(2024, 2, 29));
a = du(dt(2024, 2, 29), dt(2025, 2, 28)); eq('29 Feb 2024 to 28 Feb 2025 is one year', ymd(a.exclusive), [1, 0, 0]); eq('years clamp flagged', a.exclusive.yearsClamped, true);
a = du(dt(2024, 2, 29), dt(2025, 3, 1)); eq('29 Feb 2024 to 1 Mar 2025', ymd(a.exclusive), [1, 0, 1]);
a = du(dt(1947, 8, 15), dt(2026, 8, 15)); eq('79 years', ymd(a.exclusive), [79, 0, 0]); eq('79 years total months', a.exclusive.totalMonths, 948);
/* a month is not 30 days and a year is not 365 days */
a = du(dt(2026, 1, 1), dt(2026, 1, 31)); eq('30 days is not a month', ymd(a.exclusive), [0, 0, 30]); a = du(dt(2026, 2, 1), dt(2026, 3, 1)); eq('28 days is one month', ymd(a.exclusive), [0, 1, 0]);
a = du(dt(2024, 1, 1), dt(2025, 1, 1)); eq('366 days is one year', ymd(a.exclusive), [1, 0, 0]); eq('366 days weeks', [a.exclusive.fullWeeks, a.exclusive.weekRest], [52, 2]);
/* approximate figures */
a = du(dt(2026, 1, 1), dt(2027, 1, 1)); eq('approx years for 365 days', +a.exclusive.approxYears.toFixed(3), 0.999); eq('approx months for 365 days', +a.exclusive.approxMonths.toFixed(2), 11.99);
eq('weeks decimal', +du(dt(2026, 1, 1), dt(2026, 1, 11)).exclusive.weeks.toFixed(4), 1.4286);
/* reverse, invalid */
a = du(dt(2026, 12, 31), dt(2026, 1, 1)); eq('reverse flagged and same', [a.reversed, ymd(a.exclusive)], [true, [0, 11, 30]]); eq('invalid', du(dt(2026, 2, 30), dt(2026, 3, 1)).ok, false);
/* independent reference using JS Date (UTC): add k months with clamp, largest k that does not pass the end */
function dimRef(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function addMonRef(y, m, d, k) { var t = (m - 1) + k, ny = y + Math.floor(t / 12), nm = ((t % 12) + 12) % 12 + 1; return Date.UTC(ny, nm - 1, Math.min(d, dimRef(ny, nm))); }
var seed = 31337; function rnd(n) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; }
var bad = 0, t;
for (t = 0; t < 20000; t++) {
  var s1 = D.toDays(1900, 1, 1) + rnd(75000), e1 = s1 + rnd(40000), sc = D.fromDays(s1), ec = D.fromDays(e1), g = du(sc, ec);
  [false, true].forEach(function (inc) {
    var endUtc = Date.UTC(ec.y, ec.m - 1, ec.d) + (inc ? 86400000 : 0), k = 0;
    while (addMonRef(sc.y, sc.m, sc.d, k + 1) <= endUtc) k++;
    var rest = Math.round((endUtc - addMonRef(sc.y, sc.m, sc.d, k)) / 86400000), w = inc ? g.inclusive : g.exclusive;
    if (w.totalMonths !== k || w.monthRestDays !== rest || w.ymd.y !== Math.floor(k / 12) || w.ymd.m !== k % 12 || w.ymd.d !== rest) bad++;
    if (w.days !== Math.round((Date.UTC(ec.y, ec.m - 1, ec.d) - Date.UTC(sc.y, sc.m - 1, sc.d)) / 86400000) + (inc ? 1 : 0)) bad++;
    if (w.hours !== w.days * 24 || w.minutes !== w.days * 1440 || w.seconds !== w.days * 86400 || w.fullWeeks * 7 + w.weekRest !== w.days) bad++;
  });
}
eq('brute-force mismatches against an independent Date-based reference over 20000 random cases', bad, 0);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
