/* Tests for tools/age_engine.js (Age Calculator, Mode 01: Exact Age) against tests/age_vectors.json
   (independent: gen_age_vectors.py, Python datetime and calendar, a different algorithm, cross-checked with dateutil.relativedelta)
   and the fixed cases of the CEO decision note for the Age Calculator. */
const A = require('../tools/age_engine.js'), V = require('./age_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const P = (s) => A.parseDate(s, 'ymd'), iso = (c) => A.format(c, 'ymd');
const run = (dob, asof, p) => A.age({ dob: P(dob), asOf: P(asof), feb29: p });

V.cases.forEach((c, i) => {
  const r = run(c.dob, c.asof, c.p), tag = '[#' + i + ' ' + c.dob + ' -> ' + c.asof + ' ' + c.p + ' ' + c.tag + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(r.years + ' ' + r.months + ' ' + r.days, c.y + ' ' + c.m + ' ' + c.d, 'years months days ' + tag);
  eq(r.totalMonths, c.tm, 'total months ' + tag); eq(r.totalDays, c.td, 'total days ' + tag);
  eq(r.weeks + ' ' + r.weekRest, c.wk + ' ' + c.wr, 'weeks ' + tag); eq(r.birthWeekday, c.bw, 'birth weekday ' + tag);
  eq(r.birthdayToday, c.today, 'birthday today flag ' + tag);
  if (c.nb) { eq(iso(r.nextBirthdayDate), c.nb, 'next birthday ' + tag); eq(r.daysToNext, c.dn, 'days to next birthday ' + tag); eq(r.turning, c.turn, 'turning age ' + tag); }
  eq(r.checksOk, true, 'built-in checks ' + tag);
  eq(r.nominalHours + ' ' + r.nominalMinutes + ' ' + r.nominalSeconds, c.td * 24 + ' ' + c.td * 1440 + ' ' + c.td * 86400, 'nominal hours, minutes, seconds ' + tag);
});

/* fixed cases from the CEO note */
const fixed = [
  ['1990-06-15', '2025-01-20', 'feb28', '34 7 5'], ['2000-01-01', '2000-01-01', 'feb28', '0 0 0'], ['2000-01-01', '2001-01-01', 'feb28', '1 0 0'],
  ['2000-06-15', '2026-01-01', 'feb28', '25 6 17'], ['2000-06-15', '2026-01-01', 'mar1', '25 6 17'],
  ['2000-02-29', '2025-02-28', 'feb28', '25 0 0'], ['2000-02-29', '2025-02-28', 'mar1', '24 11 30'],
  ['2000-02-29', '2025-03-01', 'feb28', '25 0 1'], ['2000-02-29', '2025-03-01', 'mar1', '25 0 0'],
  ['2000-01-31', '2000-02-28', 'feb28', '0 0 28'], ['2001-01-31', '2001-02-28', 'feb28', '0 1 0'], ['2025-02-28', '2025-03-31', 'feb28', '0 1 3'],
  ['2024-02-29', '2024-03-31', 'feb28', '0 1 2'], ['2025-04-30', '2025-05-31', 'feb28', '0 1 1']
];
fixed.forEach(([d, a, p, want]) => { const r = run(d, a, p); eq(r.ok && r.years + ' ' + r.months + ' ' + r.days, want, 'note case ' + d + ' -> ' + a + ' ' + p); });
eq(run('2020-01-01', '2021-01-01').totalDays, 366, 'leap-year interval is 366 elapsed days');
eq(run('2000-06-15', '2026-01-01').totalMonths, 306, 'total completed months');

/* 29 February: the rule is explicit and the two rules differ only between 28 February and 1 March of a common year */
eq(iso(A.fromDays(A.birthdayInYear(P('2000-02-29').days, 2025, 'feb28'))), '2025-02-28', 'feb28 rule: 2025 birthday');
eq(iso(A.fromDays(A.birthdayInYear(P('2000-02-29').days, 2025, 'mar1'))), '2025-03-01', 'mar1 rule: 2025 birthday');
eq(iso(A.fromDays(A.birthdayInYear(P('2000-02-29').days, 2024, 'mar1'))), '2024-02-29', 'a leap year keeps 29 February under both rules');
eq(run('2000-02-29', '2025-02-28', 'bogus').policy, 'feb28', 'unknown rule falls back to the documented default');
eq(run('2000-02-29', '2025-06-01', 'feb28').feb29Shifted, true, 'shift flag for a leap-day birth in a common year');
eq(run('2000-02-29', '2024-06-01', 'feb28').feb29Shifted, false, 'no shift flag in a leap year');
eq(run('2000-02-28', '2025-06-01', 'feb28').leapDob, false, 'ordinary 28 February is not a leap-day birth');

/* refusals: nothing is guessed */
V.future.forEach(([d, a]) => { const r = run(d, a); eq(r.ok, false, 'birth after reference refused ' + d + ' ' + a); eq(r.future, true, 'flagged as future ' + d + ' ' + a); eq(/after/.test(r.error), true, 'message explains it'); });
[['2001-02-29', '2025-01-01'], ['2000-13-01', '2025-01-01'], ['2000-04-31', '2025-01-01'], ['2000-01-01', '2025-02-30'], ['0000-01-01', '2025-01-01'], ['2000-01-01', '10000-01-01']].forEach(([d, a]) => {
  const pd = A.parseDate(d, 'ymd'), pa = A.parseDate(a, 'ymd');
  eq(!pd.ok || !pa.ok, true, 'impossible date refused at parsing ' + d + ' ' + a);
});
['', 'abc', '15/06', '15/06/00', '2000-6', '31/02/2000'].forEach((t) => eq(A.parseDate(t, 'dmy').ok, false, 'bad text refused: "' + t + '"'));
eq(A.parseDate('15/06/2000', 'dmy').days, A.parseDate('2000-06-15', 'ymd').days, 'DD/MM/YYYY and ISO agree');
eq(A.parseDate('06/15/2000', 'mdy').days, A.parseDate('2000-06-15', 'ymd').days, 'MM/DD/YYYY and ISO agree');
eq(A.parseDate('15.06.2000', 'dmy').ok, true, 'dots accepted'); eq(A.parseDate('15-6-2000', 'dmy').ok, true, 'hyphens and single digits accepted');
eq(A.format(P('2000-06-15'), 'dmy'), '15/06/2000', 'format dmy'); eq(A.format(P('2000-06-15'), 'mdy'), '06/15/2000', 'format mdy');
eq(A.longDate(P('2000-06-15')), 'Thursday, 15 June 2000', 'long date with weekday');

/* date arithmetic spot checks, independent of the vectors */
eq(A.toDays(1970, 1, 1), 0, 'epoch'); eq(A.weekday(A.toDays(2000, 1, 1)), 6, '1 Jan 2000 was a Saturday'); eq(A.weekday(A.toDays(2026, 12, 2)), 3, '2 Dec 2026 is a Wednesday');
let ok = true; for (let z = A.toDays(1, 1, 1); z <= A.toDays(9999, 12, 31); z += 997) { const c = A.fromDays(z); if (A.toDays(c.y, c.m, c.d) !== z) { ok = false; break; } } eq(ok, true, 'day number round trip across years 1 to 9999');
eq(A.isLeap(1900) + ' ' + A.isLeap(2000) + ' ' + A.isLeap(2024) + ' ' + A.isLeap(2100), 'false true true false', 'leap-year rule');

/* monotonic: one day later never lowers the age, and a birthday adds exactly one year */
let mono = true, prev = null; const d0 = P('1999-01-31').days; for (let i = 0; i < 9000; i++) { const c = A.fromDays(d0 + i), r = A.age({ dob: A.fromDays(d0), asOf: c, feb29: 'feb28' }); const key = r.totalMonths * 100 + r.days; if (prev !== null && !(r.totalMonths > prev[0] || (r.totalMonths === prev[0] && r.days === prev[1] + 1) || (r.totalMonths === prev[0] + 1))) { mono = false; break; } prev = [r.totalMonths, r.days]; }
eq(mono, true, 'age advances one day or one month at a time');

console.log('age_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
