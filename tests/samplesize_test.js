/* Tests for tools/samplesize_engine.js. Run: node tools/samplesize_test.js
   Reference values for z were produced independently with scipy.stats.norm.ppf (see tools/gen_samplesize_vectors.py). */
const SS = require('../tools/samplesize_engine.js'); let fail = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, m + ' got ' + a + ' expected ' + b);
const run = (cl, moe, p, N, extra) => SS.solveProportion(Object.assign({ cl: cl, moe: moe, p: p, N: N === undefined ? '' : N, moeType: 'abs', zMode: 'exact' }, extra || {}));
/* CEO document vectors */
[[95, 5, 50, '', 385], [95, 3, 50, '', 1068], [90, 5, 50, '', 271], [99, 5, 50, '', 664], [95, 5, 50, 1000, 278], [95, 5, 50, 200, 132], [95, 5, 10, '', 139], [95, 5, 50, 10000, 370]].forEach(v => {
  const r = run(v[0], v[1], v[2], v[3]); ok(r.ok && r.n === v[4], 'CL ' + v[0] + ' E ' + v[1] + ' p ' + v[2] + ' N ' + v[3] + ' -> ' + (r.ok ? r.n : r.error) + ' expected ' + v[4]); });
/* precision-trade-off table from the CEO document (cells recomputed with exact z; the document prints 1,845 for 99% / +-3%, the exact-z result is 1,844) */
const tbl = { 90: [752, 271, 68], 95: [1068, 385, 97], 99: [1844, 664, 166] };
Object.keys(tbl).forEach(cl => [3, 5, 10].forEach((e, i) => { const r = run(+cl, e, 50, ''); ok(r.n === tbl[cl][i], 'table ' + cl + '/' + e + ' -> ' + r.n + ' expected ' + tbl[cl][i]); }));
/* z values from scipy.stats.norm.ppf (tools/samplesize_vectors.json) */
const V = require('./samplesize_vectors.json');
Object.keys(V.z).forEach(k => near(SS.zFromConfidence(+k), V.z[k], 1e-12, 'z at ' + k));
V.proportion.forEach(v => { const r = SS.solveProportion({ cl: v.cl, moe: v.e * 100, moeType: 'abs', p: v.p * 100, N: v.N === null ? '' : v.N }); if (!r.ok) { if (!(v.p - 0 > 0)) fail++; return; } near(r.n0, v.n0, 1e-9 * Math.max(1, v.n0), 'n0 vector'); near(r.nAdj, v.n, 1e-9 * Math.max(1, v.n), 'nAdj vector'); ok(r.n === v.ceil, 'ceil vector ' + JSON.stringify(v) + ' got ' + r.n); });
/* unrounded intermediate values */
let r = run(95, 5, 50, ''); near(r.n0, 384.14588, 1e-4, 'n0'); r = run(95, 5, 50, 10000); near(r.nAdj, 369.97061, 1e-4, 'nAdj N=10000');
r = run(95, 5, 50, '', { zMode: 'round3' }); near(r.z, 1.96, 1e-12, 'round3 z'); near(r.n0, 384.16, 1e-9, 'n0 with z=1.96');
r = run(95, 5, 50, 10000, { zMode: 'round3' }); near(r.nAdj, 369.98, 0.005, 'doc adjusted 369.98');
/* achieved margin never exceeds the target, and one fewer observation would exceed it */
[[95, 5, 50, ''], [90, 3, 20, 5000], [99, 2, 35, 800], [95, 1, 50, ''], [80, 7.5, 15, 120], [95, 5, 99, 1e6]].forEach(v => { const r = run(v[0], v[1], v[2], v[3]); ok(r.ok, 'run ' + v);
  ok(r.achieved <= v[1] / 100 + 1e-12, 'achieved <= target ' + v); if (r.n > 1) ok(SS.moeProportion(r.n - 1, v[2] / 100, r.z, r.N) > v[1] / 100 - 1e-12, 'n-1 does not meet target ' + v); });
/* FPC matches the finite-population margin of error formula exactly */
r = run(95, 5, 50, 1000); near(SS.moeProportion(r.nAdj, 0.5, r.z, 1000), 0.05, 1e-12, 'FPC consistent with finite-population margin');
/* relative margin: 10% of p = 20% -> E = 2 pp */
r = SS.solveProportion({ cl: 95, moe: 10, moeType: 'rel', p: 20, N: '' }); near(r.E, 0.02, 1e-12, 'relative E'); ok(r.n === 1537, 'relative n ' + r.n);
/* small N edge cases */
r = run(95, 5, 50, 1); ok(r.ok && r.n === 1, 'N=1 -> 1'); r = run(95, 5, 50, 2); ok(r.ok && r.n === 2, 'N=2 -> 2');
/* exact integer must not be bumped by float noise: z=2 style case via custom z not available, so use n0 = 100 exactly: p=.5, E s.t. z^2*.25/E^2=100 */
ok(SS.ceilN(100.00000000000001) === 100 && SS.ceilN(100.0000001) === 101 && SS.ceilN(385.0000000001) === 385, 'ceilN');
/* validation */
const errs = [[run(95, 0, 50, ''), 'moe'], [run(95, -1, 50, ''), 'moe'], [run(95, 100, 50, ''), 'moe'], [run(95, 'abc', 50, ''), 'moe'], [run(95, 0.00001, 50, ''), 'moe'], [run(0, 5, 50, ''), 'cl'], [run(100, 5, 50, ''), 'cl'], [run(150, 5, 50, ''), 'cl'], [run(49, 5, 50, ''), 'cl'], [run('', 5, 50, ''), 'cl'],
  [run(95, 5, 0, ''), 'p'], [run(95, 5, 100, ''), 'p'], [run(95, 5, -5, ''), 'p'], [run(95, 5, '', ''), 'p'], [run(95, 5, 50, 0), 'N'], [run(95, 5, 50, -10), 'N'], [run(95, 5, 50, 12.5), 'N'], [run(95, 5, 50, 'abc'), 'N'],
  [SS.solveProportion({ cl: 95, moe: 150, moeType: 'rel', p: 50, N: '' }), 'moe']];
errs.forEach((e, i) => ok(e[0].ok === false && e[0].field === e[1], 'validation case ' + i + ' ' + JSON.stringify(e[0]).slice(0, 80)));
/* parsing */
ok(SS.parseNum('10,000') === 10000 && SS.parseNum('5%') === 5 && SS.parseNum(' 0.05 ') === 0.05 && isNaN(SS.parseNum('1,2')) && isNaN(SS.parseNum('')) && isNaN(SS.parseNum('5 5')) && isNaN(SS.parseNum('NaN')) && isNaN(SS.parseNum('Infinity')), 'parseNum');
r = run(95, 5, 50, '10,000'); ok(r.ok && r.n === 370, 'comma population'); r = run(95, 5, 50, 'unlimited'); ok(r.ok && r.n === 385 && !r.fpcApplied, 'unlimited keyword');
/* warnings */
r = run(95, 5, 3, ''); ok(r.warnings.some(w => /normal approximation/.test(w)), 'low np warning'); r = run(95, 20, 10, ''); ok(r.warnings.some(w => /runs past/.test(w)), 'interval past 0');
r = run(95, 5, 10, ''); ok(r.nConservative === 385 && r.warnings.some(w => /50%/.test(w)), 'conservative note');
/* curve is monotone: smaller margin needs more observations */
const cv = SS.curveProportion({ cl: 95, p: 50, N: '' }, [1, 2, 3, 5, 10]); ok(cv.length === 5 && cv.every((x, i) => i === 0 || x.n < cv[i - 1].n), 'curve monotone');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
