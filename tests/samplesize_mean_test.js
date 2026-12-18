/* Tests for Mode 02 (sample size for means). Run: node tools/samplesize_test_mean.js. Reference values from scipy.stats.t.ppf / norm.ppf. */
const SS = require('../tools/samplesize_engine.js'), V = require('./samplesize_vectors_mean.json'); let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
V.t.forEach(v => { const g = SS.tCritical(v.cl, v.df); ok(Math.abs(g - v.v) <= 1e-9 * Math.max(1, v.v), 't ' + v.cl + ' df ' + v.df + ' got ' + g + ' want ' + v.v); });
V.mean.forEach(v => { const r = SS.solveMean({ cl: v.cl, sd: v.sd, moe: v.E, moeType: 'abs', method: v.m, N: v.N === null ? '' : v.N }); ok(r.ok && r.n === v.n, JSON.stringify(v) + ' got ' + (r.ok ? r.n : r.error)); });
const g = (o) => SS.solveMean(Object.assign({ cl: 95, sd: 12, moe: 2, moeType: 'abs', method: 'z', N: '' }, o));
ok(g({}).n === 139, 'CEO example 139'); ok(Math.abs(g({}).n0 - 138.2976) < 0.01, 'n0 138.30 (z=1.96 gives 138.2976, exact z 138.2925)');
ok(g({ method: 't' }).n === 141, 't example ' + g({ method: 't' }).n);
const rel = g({ sd: 4, moe: 5, moeType: 'rel', mean: 20 }); ok(rel.ok && Math.abs(rel.E - 1) < 1e-12, 'relative E');
[[g({ sd: 0 }), 'sd'], [g({ sd: -1 }), 'sd'], [g({ sd: 'x' }), 'sd'], [g({ moe: 0 }), 'moe'], [g({ cl: 100 }), 'cl'], [g({ N: 0 }), 'N'], [g({ moeType: 'rel', mean: '' }), 'mean'], [g({ moeType: 'rel', mean: 0 }), 'mean']].forEach((e, i) => ok(e[0].ok === false && e[0].field === e[1], 'validation ' + i));
const a = g({ method: 't', N: 50 }); ok(a.ok && a.n < 50, 'finite t'); ok(a.achieved <= 2 + 1e-9, 'achieved <= target');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
