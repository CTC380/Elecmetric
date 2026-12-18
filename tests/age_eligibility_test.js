/* Tests for eligibility() in tools/age_engine.js (Mode 05) against tests/age_eligibility_vectors.json (independent Python implementation). */
const A = require('../tools/age_engine.js'), V = require('./age_eligibility_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const P = (s) => A.parseDate(s, 'ymd'), iso = (z) => z === null ? null : A.format(A.fromDays(z), 'ymd');
V.cases.forEach((c, i) => {
  const tag = '[#' + i + ' ' + c.dob + ' cut ' + c.cut + ' ' + c.min + '-' + c.max + ' ' + c.rule + ' +' + c.relax + ' ' + c.p + ']';
  const r = A.eligibility({ dob: P(c.dob), cutoff: P(c.cut), min: c.min, max: c.max, rule: c.rule, relax: c.relax, feb29: c.p });
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(r.years, c.years, 'completed years ' + tag); eq(r.eligible, c.elig, 'verdict ' + tag); eq(r.U, c.U, 'limit U ' + tag);
  eq(r.rangeEmpty, c.empty, 'range empty ' + tag);
  if (!c.empty) { eq(r.openFrom ? 'open' : iso(r.dobFrom), c.lo === null ? 'open' : c.lo, 'earliest date of birth ' + tag); eq(iso(r.dobTo), c.hi, 'latest date of birth ' + tag); }
  if (c.other !== null) eq(r.otherRuleEligible, c.other, 'other wording verdict ' + tag);
  eq(r.checksOk, true, 'built-in checks ' + tag);
  eq(r.reason, r.years < 0 ? 'notBorn' : c.elig ? 'eligible' : (c.min !== null && c.years < c.min ? 'tooYoung' : 'overAge'), 'reason ' + tag);
});
/* the notification-style example: age limit 18 to 27 as on 1 January 2026 -> born 2 Jan 1999 to 1 Jan 2008 */
let r = A.eligibility({ dob: P('2000-06-15'), cutoff: P('2026-01-01'), min: 18, max: 27, rule: 'under', relax: 0 });
eq(iso(r.dobFrom) + ' ' + iso(r.dobTo) + ' ' + r.eligible, '1999-01-02 2008-01-01 true', 'born between 2 Jan 1999 and 1 Jan 2008');
r = A.eligibility({ dob: P('1999-01-01'), cutoff: P('2026-01-01'), min: 18, max: 27, rule: 'under', relax: 0 }); eq(r.reason, 'overAge', 'completes 27 on the cut-off: not eligible when must-not-have-completed-27');
r = A.eligibility({ dob: P('1999-01-01'), cutoff: P('2026-01-01'), min: 18, max: 27, rule: 'upto', relax: 0 }); eq(r.reason, 'eligible', 'same person is eligible when up to 27 years is allowed'); eq(r.otherRuleEligible, false, 'other wording differs');
r = A.eligibility({ dob: P('2008-01-02'), cutoff: P('2026-01-01'), min: 18, max: 27, rule: 'under', relax: 0 }); eq(r.reason, 'tooYoung', 'one day short of 18');
r = A.eligibility({ dob: P('2030-01-01'), cutoff: P('2026-01-01'), min: 18, max: 27, rule: 'under', relax: 0 }); eq(r.reason, 'notBorn', 'born after the cut-off date');
/* window of cut-off dates for one person */
r = A.eligibility({ dob: P('2000-06-15'), cutoff: P('2026-01-01'), min: 18, max: 27, rule: 'under', relax: 0 }); eq(iso(r.firstEligibleCutoff) + ' ' + iso(r.lastEligibleCutoff), '2018-06-15 2027-06-14', 'eligible for cut-off dates 15 Jun 2018 to 14 Jun 2027');
/* only the cut-off for which the person is eligible: every cut-off day around the window edges */
[['2000-06-15', 18, 27, 'under', 0], ['2000-02-29', 18, 27, 'upto', 5]].forEach(([d, mn, mx, rule, rl]) => ['feb28', 'mar1'].forEach((p) => {
  const w = A.eligibility({ dob: P(d), cutoff: P('2026-01-01'), min: mn, max: mx, rule, relax: rl, feb29: p });
  for (let k = -3; k <= 3; k++) { [w.firstEligibleCutoff, w.lastEligibleCutoff].forEach((z, j) => { const c = A.fromDays(z + k), e = A.eligibility({ dob: P(d), cutoff: c, min: mn, max: mx, rule, relax: rl, feb29: p });
    eq(e.eligible, j === 0 ? k >= 0 : k <= 0, 'window edge ' + d + ' ' + p + ' ' + (j ? 'last' : 'first') + ' ' + k); }); }
}));
/* validation */
eq(A.eligibility({ dob: P('2000-01-01'), cutoff: P('2026-01-01'), min: null, max: null, rule: 'under', relax: 0 }).ok, false, 'needs a limit');
eq(A.eligibility({ dob: P('2000-01-01'), cutoff: P('2026-01-01'), min: 200, max: null, rule: 'under', relax: 0 }).ok, false, 'min out of range');
eq(A.eligibility({ dob: P('2000-01-01'), cutoff: P('2026-01-01'), min: 18, max: 27, rule: 'under', relax: 99 }).ok, false, 'relaxation out of range');
eq(A.eligibility({ dob: P('2000-01-01'), cutoff: P('2026-01-01'), min: 30, max: 27, rule: 'under', relax: 0 }).rangeEmpty, true, 'min above max: nobody eligible');
console.log('age_eligibility_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
