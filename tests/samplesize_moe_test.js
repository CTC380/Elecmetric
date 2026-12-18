/* Tests for Mode 03 (margin of error and confidence interval). Reference values: scipy norm/t/beta (tools/samplesize_vectors_moe.json). Run: node tools/samplesize_test_moe.js */
const SS = require('../tools/samplesize_engine.js'), V = require('./samplesize_vectors_moe.json'); let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, m + ' got ' + a + ' want ' + b);
V.prop.forEach(v => { const r = SS.solveMoeProportion({ cl: v.cl, n: v.n, input: 'count', x: v.x, N: v.N === null ? '' : v.N }); if (!r.ok) { ok(false, 'prop ' + JSON.stringify(v) + r.error); return; }
  if (r.census) return; ['wald', 'wilson', 'ac', 'cp'].forEach(k => { near(r.intervals[k].lo, v[k][0], 1e-9, k + ' lo ' + JSON.stringify(v)); near(r.intervals[k].hi, v[k][1], 1e-9, k + ' hi ' + JSON.stringify(v)); }); near(r.moe, v.moe, 1e-12, 'moe'); });
V.mean.forEach(v => { const r = SS.solveMoeMean({ cl: v.cl, n: v.n, mean: 50.2, sd: 3.7, method: v.m, N: v.N === null ? '' : v.N }); ok(r.ok, 'mean run'); near(r.moe, v.moe, 1e-9, 'mean moe ' + JSON.stringify(v)); });
/* known cases */
let r = SS.solveMoeProportion({ cl: 95, n: 385, input: 'percent', p: 50 }); near(r.moe * 100, 4.9948, 5e-4, 'MoE at n=385 about 5 pp');
r = SS.solveMoeProportion({ cl: 95, n: 1000, input: 'count', x: 500 }); near(r.moe * 100, 3.0992, 5e-4, 'n=1000 ~3.1 pp');
r = SS.solveMoeProportion({ cl: 95, n: 10, input: 'count', x: 0 }); ok(r.intervals.wald.lo === 0 && r.intervals.wald.hi === 0 && r.intervals.wilson.hi > 0.25 && r.warnings.length > 0, 'zero successes: Wald degenerate, Wilson not');
r = SS.solveMoeProportion({ cl: 95, n: 50, input: 'count', x: 50, N: 50 }); ok(r.ok && r.census && r.moe === 0, 'census');
/* consistency with Mode 01: sample size from Mode 01 gives margin at most the target */
const m1 = SS.solveProportion({ cl: 95, moe: 5, p: 50, N: 1000, moeType: 'abs' }); r = SS.solveMoeProportion({ cl: 95, n: m1.n, input: 'percent', p: 50, N: 1000 }); ok(r.moe <= 0.05 + 1e-12, 'mode1 size meets target in mode3');
/* validation */
[[{ cl: 95, n: 0, input: 'count', x: 0 }, 'n'], [{ cl: 95, n: 10.5, input: 'count', x: 1 }, 'n'], [{ cl: 95, n: 10, input: 'count', x: 11 }, 'x'], [{ cl: 95, n: 10, input: 'count', x: -1 }, 'x'], [{ cl: 95, n: 10, input: 'count', x: 1.5 }, 'x'], [{ cl: 95, n: 10, input: 'percent', p: 101 }, 'p'],
  [{ cl: 95, n: 10, input: 'percent', p: '' }, 'p'], [{ cl: 100, n: 10, input: 'percent', p: 5 }, 'cl'], [{ cl: 95, n: 10, input: 'percent', p: 5, N: 5 }, 'N'], [{ cl: 95, n: 10, input: 'percent', p: 5, N: 0 }, 'N']].forEach((e, i) => { const q = SS.solveMoeProportion(e[0]); ok(q.ok === false && q.field === e[1], 'prop validation ' + i + ' ' + JSON.stringify(q).slice(0, 80)); });
[[{ cl: 95, n: 1, mean: 5, sd: 1 }, 'n'], [{ cl: 95, n: 10, mean: 'a', sd: 1 }, 'mean'], [{ cl: 95, n: 10, mean: 5, sd: 0 }, 'sd'], [{ cl: 95, n: 10, mean: 5, sd: -2 }, 'sd'], [{ cl: 95, n: 10, mean: 5, sd: 1, N: 9 }, 'N']].forEach((e, i) => { const q = SS.solveMoeMean(e[0]); ok(q.ok === false && q.field === e[1], 'mean validation ' + i); });
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
