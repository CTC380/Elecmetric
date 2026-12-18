/* Tests for Mode 04 (power). Reference values from scipy.stats.nct / norm / t (tools/samplesize_vectors_power.json). Run: node tools/samplesize_test_power.js */
const SS = require('../tools/samplesize_engine.js'), V = require('./samplesize_vectors_power.json'); let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, m + ' got ' + a + ' want ' + b);
V.nct.forEach(v => near(SS.nctCdf(v.t, v.df, v.d), v.v, 2e-7, 'nct ' + JSON.stringify(v)));
V.tpow.forEach(v => { const r = SS.solvePower({ test: v.test, solve: 'power', alpha: v.a, tails: v.tails, n: v.n, ratio: 1, effectInput: 'd', d: v.d }); ok(r.ok, 'run'); near(r.power, v.v, 5e-7, 'tpower ' + JSON.stringify(v)); });
V.n.forEach(v => { const r = SS.solvePower({ test: v.test, solve: 'n', alpha: v.a, tails: v.tails, power: v.target * 100, ratio: 1, effectInput: 'd', d: v.d }); ok(r.ok && r.n1 === v.n, 'n ' + JSON.stringify(v) + ' got ' + (r.ok ? r.n1 : r.error)); });
V.prop.forEach(v => { const r = SS.propPower(v.p0, v.p1, v.n, v.k, v.a, v.tails); near(r, v.v, 1e-9, 'prop ' + JSON.stringify(v)); });
/* classic values: two-sample d = 0.5, alpha 0.05, 80% power needs 64 per group; one-sample d = 0.5 needs 34 */
let r = SS.solvePower({ test: 'two', solve: 'n', alpha: 0.05, tails: 2, power: 80, ratio: 1, effectInput: 'd', d: 0.5 }); ok(r.n1 === 64 && r.n2 === 64, 'two-sample d=0.5 -> 64 per group, got ' + r.n1);
r = SS.solvePower({ test: 'one', solve: 'n', alpha: 0.05, tails: 2, power: 80, effectInput: 'd', d: 0.5 }); ok(r.n1 === 34, 'one-sample d=0.5 -> 34, got ' + r.n1);
r = SS.solvePower({ test: 'two', solve: 'power', alpha: 0.05, tails: 2, n: 64, ratio: 1, effectInput: 'd', d: 0.5 }); near(r.power, 0.8015, 5e-4, 'power at n=64');
/* raw effect input and unequal allocation */
r = SS.solvePower({ test: 'two', solve: 'n', alpha: 0.05, tails: 2, power: 80, ratio: 2, effectInput: 'raw', diff: 5, sd: 10 }); ok(r.ok && Math.abs(r.d - 0.5) < 1e-12 && r.n2 === Math.floor(r.n1 * 2) && r.n1 < 64 && r.n1 + r.n2 > 128 - 1, 'unequal allocation, got ' + r.n1 + '/' + r.n2);
/* power rises with n, falls with smaller effect */
const pw = (n, d) => SS.solvePower({ test: 'two', solve: 'power', alpha: 0.05, tails: 2, n: n, ratio: 1, effectInput: 'd', d: d }).power; ok(pw(30, 0.5) < pw(60, 0.5) && pw(60, 0.5) > pw(60, 0.3), 'monotone');
/* minimum detectable effect round trip */
r = SS.solvePower({ test: 'two', solve: 'effect', alpha: 0.05, tails: 2, power: 80, n: 64, ratio: 1 }); near(r.d, 0.4983, 2e-3, 'MDE d at n=64'); near(pw(64, r.d), 0.8, 1e-6, 'MDE power round trip');
r = SS.solvePower({ test: 'prop2', solve: 'effect', alpha: 0.05, tails: 2, power: 80, n: 400, ratio: 1, p0: 30, direction: 'up' }); ok(r.ok && r.p1 > 0.3 && Math.abs(SS.propPower(0.3, r.p1, 400, 1, 0.05, 2) - 0.8) < 1e-7, 'prop MDE round trip');
r = SS.solvePower({ test: 'prop2', solve: 'n', alpha: 0.05, tails: 2, power: 80, ratio: 1, p0: 50, p1: 60 }); ok(r.ok && r.n1 === 388 || r.n1 === 387 || r.n1 === 389, 'two-prop 50 vs 60 about 388 per group, got ' + r.n1); ok(r.power >= 0.8 && SS.propPower(0.5, 0.6, r.n1 - 1, 1, 0.05, 2) < 0.8, 'two-prop minimal');
r = SS.solvePower({ test: 'prop1', solve: 'n', alpha: 0.05, tails: 2, power: 80, p0: 50, p1: 60 }); ok(r.ok && r.n1 > 190 && r.n1 < 200, 'one-prop 50 vs 60 about 194, got ' + r.n1);
/* validation */
const v0 = { test: 'two', solve: 'n', alpha: 0.05, tails: 2, power: 80, ratio: 1, effectInput: 'd', d: 0.5 };
[[{ alpha: 0 }, 'alpha'], [{ alpha: 5 }, 'alpha'], [{ alpha: 'x' }, 'alpha'], [{ power: 40 }, 'power'], [{ power: 100 }, 'power'], [{ d: 0 }, 'd'], [{ d: -1 }, 'd'], [{ d: 50 }, 'd'], [{ ratio: 0 }, 'ratio'], [{ ratio: 50 }, 'ratio'], [{ effectInput: 'raw', diff: 0, sd: 1 }, 'diff'], [{ effectInput: 'raw', diff: 1, sd: 0 }, 'sd'],
  [{ solve: 'power', n: 1 }, 'n'], [{ solve: 'power', n: 10.5 }, 'n'], [{ test: 'prop2', p0: 0, p1: 50 }, 'p0'], [{ test: 'prop2', p0: 50, p1: 100 }, 'p1'], [{ test: 'prop2', p0: 50, p1: 50 }, 'p1']].forEach((e, i) => { const q = SS.solvePower(Object.assign({}, v0, e[0])); ok(q.ok === false && q.field === e[1], 'validation ' + i + ' ' + JSON.stringify(q).slice(0, 90)); });
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
