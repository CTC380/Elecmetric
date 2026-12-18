/* Tests for Mode 06 (week numbers and date information) against tests/date_week_vectors.json (independent: Python isocalendar / fromisocalendar),
   week-to-dates lookups, validation, and the built page. */
const E = require('../tools/date_engine.js'), V = require('./date_week_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const P = (s) => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };
for (const c of V.dates) {
  const r = E.dateInfo(P(c.d), [0, 6]), t = c.d;
  if (!r.ok) { bad('failed ' + t + ' ' + r.error); continue; }
  eq(r.iso.week, c.week, 'ISO week ' + t); eq(r.iso.year, c.wy, 'ISO week-year ' + t); eq(r.weekday, c.wd, 'weekday ' + t); eq(r.dayOfYear, c.doy, 'day of year ' + t);
  eq(r.quarter, c.q, 'quarter ' + t); eq(r.leap ? 1 : 0, c.leap, 'leap ' + t); eq(r.usWeek, c.us, 'Sunday-start week ' + t); eq(r.isoWeeksInYear, c.wiy, 'weeks in ISO year ' + t);
  eq(r.isoWeekDate.slice(-1), c.iwd, 'ISO weekday digit ' + t); ok(r.checksOk, 'built-in checks ' + t);
  eq(E.WN[(r.weekday + 6) % 7 === 0 ? 1 : r.weekday], E.WN[r.weekday === 0 ? 0 : r.weekday], 'weekday name stable ' + t);
}
const Z = (s) => { const p = P(s); return E.toDays(p.y, p.m, p.d); };
for (const w of V.weeks) {
  const r = E.weekDates(w.y, w.w);
  if (w.end === null || w.start < '0001-01-01') { ok(!r.ok || r.start === Z(w.start), 'edge week ' + w.y + '-W' + w.w); continue; }
  if (!r.ok) { bad('weekDates failed ' + w.y + '-W' + w.w + ' ' + r.error); continue; }
  eq(r.start, Z(w.start), 'start ' + w.y + '-W' + w.w); eq(r.end, Z(w.end), 'end ' + w.y + '-W' + w.w); ok(r.checksOk, 'week checks ' + w.y + '-W' + w.w);
}
/* examples and validation */
const di = (s, wk) => E.dateInfo(P(s), wk || [0, 6]);
eq(di('2021-01-01').isoWeekDate, '2020-W53-5', '1 Jan 2021'); eq(di('2024-12-30').isoWeekDate, '2025-W01-1', '30 Dec 2024'); eq(di('2026-12-31').isoWeekDate, '2026-W53-4', '31 Dec 2026'); eq(di('2027-01-01').isoWeekDate, '2026-W53-5', '1 Jan 2027');
ok(di('2021-01-01').yearDiffers && !di('2026-12-03').yearDiffers, 'week-year differs flag');
eq(di('2026-12-05').isWeekend, true, 'Saturday is a weekend'); eq(di('2026-12-05', [5, 6]).isWeekend, true, 'Saturday with Fri+Sat weekend'); eq(di('2026-12-06', [5, 6]).isWeekend, false, 'Sunday is a working day with a Fri+Sat weekend'); eq(di('2026-12-04', [5, 6]).isWeekend, true, 'Friday with Fri+Sat weekend');
eq(E.isoWeeksInYear(2026), 53, '2026 has 53 ISO weeks'); eq(E.isoWeeksInYear(2027), 52, '2027 has 52'); eq(E.isoWeeksInYear(2020), 53, '2020 has 53'); eq(E.isoWeeksInYear(2032), 53, '2032 has 53 (leap year starting Thursday)');
ok(!di('2026-02-30').ok, 'invalid date rejected'); ok(!E.weekDates(2027, 53).ok, 'week 53 of 2027 does not exist'); ok(!E.weekDates(2026, 0).ok, 'week 0'); ok(!E.weekDates(0, 1).ok, 'year 0'); ok(!E.weekDates(10000, 1).ok, 'year 10000'); ok(!E.weekDates(2026, 1.5).ok, 'fractional week'); ok(!E.weekDates(9999, 52).ok, 'last week reaches past 9999');
/* the old address is now a redirect stub to the iso-week-number-calculator page (consolidated in v1.99.167) */
const pg = fs.readFileSync(path.join(__dirname, '..', 'calculators', 'week-number-calculator', 'index.html'), 'utf8');
ok(/data-redirect="iso-week-number-calculator"/.test(pg) && /name="robots" content="noindex"/.test(pg) && /rel="canonical" href="..\/iso-week-number-calculator\/"/.test(pg), 'week-number-calculator is a noindex redirect stub to iso-week-number-calculator');
ok(fs.existsSync(path.join(__dirname, '..', 'calculators', 'iso-week-number-calculator', 'index.html')), 'redirect target exists');
console.log('date week tests: ' + n + ' checks' + (fail ? ', ' + fail + ' FAILED' : ', all passed')); process.exit(fail ? 1 : 0);
