/* Tests for ageDifference in tools/age_engine.js (Mode 04) against tests/age_difference_vectors.json (independent Python implementation). */
const A = require('../tools/age_engine.js'), V = require('./age_difference_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const P = (s) => A.parseDate(s, 'ymd'), iso = (z) => A.format(A.fromDays(z), 'ymd');
V.cases.forEach((c, i) => {
  const tag = '[#' + i + ' ' + c.a + ' / ' + c.b + ' ' + c.asof + ' ' + c.p + ']';
  const r = A.ageDifference({ a: P(c.a), b: P(c.b), asOf: c.asof ? P(c.asof) : null, feb29: c.p });
  if (!r.ok) { bad(tag + ' rejected ' + r.error); return; }
  eq(r.older, c.older, 'who is older ' + tag); eq(r.gap.years + ' ' + r.gap.months + ' ' + r.gap.days, c.gy + ' ' + c.gm + ' ' + c.gd, 'gap y m d ' + tag);
  eq(r.gapDays, c.gtd, 'gap days ' + tag); eq(r.gapWeeks + ' ' + r.gapWeekRest, c.gwk + ' ' + c.gwr, 'gap weeks ' + tag); eq(r.checksOk, true, 'built-in checks ' + tag);
  if (c.asof) {
    const f = (x) => x.ok ? [x.years, x.months, x.days, x.totalDays].join(',') : 'none';
    eq(f(r.ageA), c.A ? c.A.join(',') : 'none', 'age A ' + tag); eq(f(r.ageB), c.B ? c.B.join(',') : 'none', 'age B ' + tag);
    eq(r.yearsApart, c.apart, 'years apart ' + tag);
    if (c.reachAge !== undefined) { eq(r.reachAge, c.reachAge, 'reach age ' + tag); if (c.reach) eq(iso(r.reachDay), c.reach, 'reach date ' + tag); }
  }
  /* swapping the two people never changes the gap */
  const s = A.ageDifference({ a: P(c.b), b: P(c.a), asOf: null, feb29: c.p });
  eq(s.gap.years + ' ' + s.gap.months + ' ' + s.gap.days + ' ' + s.gapDays, c.gy + ' ' + c.gm + ' ' + c.gd + ' ' + c.gtd, 'swap symmetry ' + tag);
});
/* fixed examples */
const d = (a, b, as, p) => A.ageDifference({ a: P(a), b: P(b), asOf: as ? P(as) : null, feb29: p || 'feb28' });
let r = d('2000-06-15', '2002-11-25'); eq(r.gap.years + ' ' + r.gap.months + ' ' + r.gap.days + ' ' + r.older, '2 5 10 a', 'A is older by 2y 5m 10d');
r = d('2002-11-25', '2000-06-15'); eq(r.older, 'b', 'B is older when swapped');
r = d('2000-06-15', '2000-06-15'); eq(r.same + ' ' + r.gap.totalDays, 'true 0', 'same date of birth');
r = d('2000-06-15', '2001-06-15'); eq(r.gap.years + ' ' + r.gap.months + ' ' + r.gap.days, '1 0 0', 'exactly one year apart');
r = d('2000-02-29', '2001-02-28', null, 'feb28'); eq(r.gap.years + ' ' + r.gap.months + ' ' + r.gap.days, '1 0 0', '29 Feb vs 28 Feb next year, 28 Feb rule');
r = d('2000-02-29', '2001-02-28', null, 'mar1'); eq(r.gap.years + ' ' + r.gap.months + ' ' + r.gap.days, '0 11 30', '29 Feb vs 28 Feb next year, 1 Mar rule');
r = d('2000-06-15', '2002-11-25', '2026-12-02'); eq(r.ageA.years + ' ' + r.ageB.years + ' ' + r.yearsApart, '26 24 2', 'ages and years apart on 2 Dec 2026');
r = d('2000-06-15', '2002-11-25', '2001-01-01'); eq(r.ageB.notBorn, true, 'younger not yet born on the reference date'); eq(r.yearsApart, null, 'no years apart when one is not born');
eq(d('2000-02-30', '2002-01-01').ok, false, 'invalid date refused'); eq(d('2000-01-01', '2002-01-01', null).ok, true, 'reference date is optional');
console.log('age_difference_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
