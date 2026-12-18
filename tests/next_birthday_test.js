/* Tests for the Mode 03 helpers of tools/age_engine.js against tests/next_birthday_vectors.json (independent Python implementation). */
const A = require('../tools/age_engine.js'), V = require('./next_birthday_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const P = (s) => A.parseDate(s, 'ymd'), iso = (z) => A.format(A.fromDays(z), 'ymd');
V.cases.forEach((c, i) => {
  const tag = '[#' + i + ' ' + c.dob + ' / ' + c.asof + ' ' + c.p + ']', dob = P(c.dob).days, as = P(c.asof).days;
  const nb = A.nextBirthdays(dob, as, 12, c.p);
  eq(nb.length, c.nb.length, 'count ' + tag);
  nb.forEach((b, k) => { const e = c.nb[k]; if (!e) return; eq(iso(b.day), e.d, 'date ' + k + ' ' + tag); eq(b.weekday, e.wd, 'weekday ' + k + ' ' + tag); eq(b.turning, e.turn, 'turning ' + k + ' ' + tag); eq(b.away, e.away, 'days away ' + k + ' ' + tag); });
  if (c.cd) { const d = A.countdown(as, nb[0].day); eq(d.months + ' ' + d.days + ' ' + d.total + ' ' + d.weeks + ' ' + d.weekRest, c.cd.m + ' ' + c.cd.d + ' ' + c.cd.t + ' ' + c.cd.w + ' ' + c.cd.wr, 'countdown ' + tag); }
  /* agrees with the Mode 01 engine on the very next birthday */
  const r = A.age({ dob: P(c.dob), asOf: P(c.asof), feb29: c.p }); if (r.ok && nb[0]) { eq(r.nextBirthday, nb[0].day, 'Mode 01 next birthday ' + tag); eq(r.daysToNext, nb[0].away, 'Mode 01 days to next ' + tag); }
  Object.keys(c.life).forEach((k) => eq(iso(A.lifeDay(dob, +k)), c.life[k], 'life day ' + k + ' ' + tag));
});
eq(A.countdown(10, 5), null, 'countdown backwards refused'); eq(A.countdown(10, 10).total, 0, 'zero countdown');
const t = A.nextBirthdays(P('2000-06-15').days, P('2026-06-15').days, 3, 'feb28'); eq(t[0].away, 0, 'birthday today is 0 days away'); eq(t[1].away, 365, 'following birthday');
eq(A.nextBirthdays(P('2000-06-15').days, P('2026-01-01').days, 0, 'feb28').length, 0, 'count 0');
eq(A.nextBirthdays(P('9990-06-15').days, P('9999-12-31').days, 5, 'feb28').length, 0, 'none after year 9999');
console.log('next_birthday_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
