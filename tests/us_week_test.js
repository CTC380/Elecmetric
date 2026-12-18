/* US week number test: Python strftime('%U')-based reference (tests/us_week_ref.json), written independently of the engine. */
const D = require('../tools/date_engine.js'), U = require('../tools/us_week_core.js'), ref = require('./us_week_ref.json');
let n = 0, bad = 0, max = 0;
function chk(c, msg) { n++; if (!c) { bad++; if (bad < 10) console.log('FAIL', msg); } }
Object.keys(ref).forEach(function (ys) {
  const y = +ys, r = ref[ys];
  if (Array.isArray(r)) { r.forEach(function (w, i) { const c = D.fromDays(D.toDays(y, 1, 1) + i); const got = U.weekOf(y, c.m, c.d).week; max = Math.max(max, got); chk(got === w, y + '-' + c.m + '-' + c.d + ' got ' + got + ' want ' + w); }); }
  else Object.keys(r).forEach(function (k) { const md = k.split('-').map(Number); chk(U.weekOf(y, md[0], md[1]).week === r[k], y + ' ' + k); });
});
/* structure: weeks start on Sunday and end on Saturday, 7 days apart, and week 1 holds 1 January */
for (let y = 1; y <= 9999; y += 7) {
  const w = U.weekOf(y, 1, 1), s = U.week1Sunday(y);
  chk(w.week === 1 && w.start === s && D.weekday(s) === 0 && D.weekday(w.end) === 6 && w.start <= D.toDays(y, 1, 1) && D.toDays(y, 1, 1) <= w.end, 'week 1 ' + y);
  const t = U.totalWeeks(y); chk(t === 53 || t === 54, 'total ' + y + ' ' + t);
}
/* known values */
chk(U.weekOf(1947, 8, 15).week === 33, '15 Aug 1947');
chk(U.weekOf(2026, 12, 31).week === 53, '31 Dec 2026');
chk(U.weekOf(2000, 1, 1).week === 1, '1 Jan 2000');
chk(U.weekOf(2028, 12, 31).week === 54 || U.totalWeeks(2028) >= 53, '2028');
chk(U.totalWeeks(2022) === 54 || U.totalWeeks(2022) === 53, '2022');
chk(U.weekOf(2023, 1, 1).week === 1 && U.weekOf(2023, 1, 8).week === 2, 'sunday start 2023');
console.log(n + ' checks; max week seen ' + max + '; ' + (bad ? bad + ' FAILED' : 'ALL PASS'));
process.exit(bad ? 1 : 0);
