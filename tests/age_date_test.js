/* Tests for the Mode 02 helpers of tools/age_engine.js (Age on Any Date): parseDateList, ageOnDates, reachDate.
   Ages come from tests/age_vectors.json (independent Python implementation), so every reference-date result is checked against it. */
const A = require('../tools/age_engine.js'), V = require('./age_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const P = (s) => A.parseDate(s, 'ymd'), iso = (z) => A.format(A.fromDays(z), 'ymd');

/* the CEO note example: born 15 June 2000, age on 1 January 2026 */
const ex = A.ageOnDates(P('2000-06-15'), [P('2026-01-01')], 'feb28')[0].result; eq(ex.years + ' ' + ex.months + ' ' + ex.days, '25 6 17', 'note example 25y 6m 17d');

/* group the independent vectors by person and check ageOnDates over many reference dates at once */
const by = {}; V.cases.forEach((c) => { (by[c.dob + '|' + c.p] = by[c.dob + '|' + c.p] || []).push(c); });
Object.keys(by).forEach((k) => {
  const [dob, p] = k.split('|'), cs = by[k], list = A.ageOnDates(P(dob), cs.map((c) => P(c.asof)), p);
  list.forEach((x, i) => { const c = cs[i], r = x.result, tag = '[' + k + ' -> ' + c.asof + ']';
    eq(r.ok, true, 'ok ' + tag); eq(r.years + ' ' + r.months + ' ' + r.days + ' ' + r.totalDays, c.y + ' ' + c.m + ' ' + c.d + ' ' + c.td, 'age on date ' + tag); });
});

/* the date a given age is reached */
eq(iso(A.reachDate(P('2000-06-15'), 18, 'feb28')), '2018-06-15', '18th birthday');
eq(iso(A.reachDate(P('2000-06-15'), 0, 'feb28')), '2000-06-15', 'age 0 is the date of birth');
eq(iso(A.reachDate(P('2000-02-29'), 18, 'feb28')), '2018-02-28', '29 Feb birth, 28 Feb rule, 18th birthday');
eq(iso(A.reachDate(P('2000-02-29'), 18, 'mar1')), '2018-03-01', '29 Feb birth, 1 Mar rule, 18th birthday');
eq(iso(A.reachDate(P('2000-02-29'), 20, 'mar1')), '2020-02-29', 'leap year keeps 29 Feb');
eq(A.reachDate(P('2000-06-15'), 8000, 'feb28'), null, 'beyond year 9999 gives none');
eq(A.reachDate(P('2000-06-15'), -1, 'feb28'), null, 'negative age refused'); eq(A.reachDate(P('2000-06-15'), 1.5, 'feb28'), null, 'fractional age refused');
/* consistency: on the date the age is reached, the engine reports exactly that many years and 0 months 0 days */
for (let yr = 0; yr <= 120; yr += 1) ['2000-06-15', '2000-02-29', '1999-01-31'].forEach((d) => ['feb28', 'mar1'].forEach((p) => {
  const z = A.reachDate(P(d), yr, p), r = A.age({ dob: P(d), asOf: A.fromDays(z), feb29: p }); eq(r.ok && r.years + ' ' + r.months + ' ' + r.days, yr + ' 0 0', 'reach date is the birthday ' + d + ' age ' + yr + ' ' + p);
  if (z > A.toDays(P(d).y, P(d).m, P(d).d)) { const r2 = A.age({ dob: P(d), asOf: A.fromDays(z - 1), feb29: p }); eq(r2.years, yr - 1, 'day before the birthday ' + d + ' ' + yr + ' ' + p); }
}));

/* date lists */
const L = A.parseDateList('Date,Label\n01/01/2026 Exam cut-off\n# comment\n\n15/08/2026, Admission\n31/04/2026\nnot a date\n01/04/2027\tRetirement ref', 'dmy');
eq(L.dates.length, 3, 'three good lines'); eq(L.errors.length, 2, 'two bad lines reported'); eq(/Line 6/.test(L.errors[0]) && /Line 7/.test(L.errors[1]), true, 'line numbers named');
eq(L.dates.map((d) => d.label).join('|'), 'Exam cut-off|Admission|Retirement ref', 'labels kept'); eq(iso(L.dates[0].days), '2026-01-01', 'dmy parsed');
eq(A.parseDateList('2026-01-01 a\n2026-12-31 b', 'dmy').dates.length, 2, 'year-first dates accepted in any format');
eq(A.parseDateList('', 'dmy').dates.length + A.parseDateList(null, 'dmy').errors.length, 0, 'empty list is empty');
/* a future date of birth gives a per-date error and does not stop the other dates */
const mix = A.ageOnDates(P('2010-01-01'), [P('2005-01-01'), P('2020-01-01')], 'feb28'); eq(mix[0].result.ok, false, 'reference before birth refused'); eq(mix[1].result.years, 10, 'next date still calculated');
console.log('age_date_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
