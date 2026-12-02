/* Run with:  node tests/engine.test.js
   Checks the shared engine against reference values generated with SciPy (tests/reference-values.json). */
const E = require('./elecmetric-stats-engine.js');
const ref = require('./reference-values.json');
const TOL = 1e-9;
let worst = 0, fails = 0, checks = 0;
function check(name, got, want) {
  checks++;
  const rel = Math.abs(got - want) / Math.max(Math.abs(want), 1e-300);
  if (rel > worst) worst = rel;
  if (!(rel <= TOL)) { fails++; console.log('FAIL', name, 'got', got, 'want', want, 'rel', rel); }
}
ref.normal_upper.forEach(([p, w]) => check('zUpper(' + p + ')', E.zUpper(p), w));
ref.t_upper.forEach(([p, df, w]) => check('tUpper(' + p + ',' + df + ')', E.tUpper(p, df), w));
ref.beta_ppf.forEach(([p, a, b, w]) => check('qbeta(' + [p, a, b] + ')', E.qbeta(p, a, b), w));
ref.chi2.forEach(([p, df, up, lo]) => {
  check('qchisqTail upper(' + p + ',' + df + ')', E.qchisqTail(p, df, true), up);
  check('qchisqTail lower(' + p + ',' + df + ')', E.qchisqTail(p, df, false), lo);
});
console.log(checks + ' checks, ' + fails + ' failures, worst relative error ' + worst.toExponential(2));
process.exit(fails ? 1 : 0);
