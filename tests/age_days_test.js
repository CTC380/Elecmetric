/* Age in Days page: total days, weeks, and the date of day N of life, checked against Python datetime vectors (tests/age_days_vectors.json).
   Usage: node tests/age_days_test.js */
const A = require('../tools/age_engine.js'); const V = require('./age_days_vectors.json');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; if (fail < 15) console.log('FAIL: ' + m); } };
const P = (s) => A.parseDate(s, 'ymd'), iso = (c) => String(c.y).padStart(4, '0') + '-' + String(c.m).padStart(2, '0') + '-' + String(c.d).padStart(2, '0');
V.forEach((v) => {
  const r = A.age({ dob: P(v.dob), asOf: P(v.on), feb29: 'feb28' });
  ok(r.ok && r.totalDays === v.days, v.dob + ' to ' + v.on + ': days ' + (r.totalDays) + ' vs ' + v.days);
  ok(r.ok && r.weeks === Math.floor(v.days / 7) && r.weekRest === v.days % 7, 'weeks ' + v.dob);
  ok(r.ok && r.nominalHours === v.days * 24, 'nominal hours ' + v.dob);
  ok(r.ok && r.checksOk, 'engine checks ' + v.dob);
  const p0 = P(v.dob), z = A.lifeDay(A.toDays(p0.y, p0.m, p0.d), v.n), c = A.fromDays(z);
  if (v.milestone) ok(iso(c) === v.milestone, 'day ' + v.n + ' of life from ' + v.dob + ': ' + iso(c) + ' vs ' + v.milestone);
  else ok(c.y > 9999, 'beyond 9999 ' + v.dob);
});
console.log('age_days_test: ' + (pass + fail) + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
