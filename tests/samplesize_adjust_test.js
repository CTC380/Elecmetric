/* Tests for Mode 05 (sample size adjustment). Reference values from an independent Python implementation (tools/samplesize_vectors_adjust.json). Run: node tools/samplesize_test_adjust.js */
const SS = require('../tools/samplesize_engine.js'), V = require('./samplesize_vectors_adjust.json'); let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, m + ' got ' + a + ' want ' + b);
V.forEach(v => { const r = SS.solveAdjust({ mode: 'forward', n: v.n, deffType: 'direct', deff: v.deff, N: v.N === null ? '' : v.N, k: v.k, elig: v.e * 100, resp: v.r * 100, ret: v.t * 100 }); ok(r.ok && r.perGroup === v.per && r.completed === v.completed && r.contacts === v.contacts, JSON.stringify(v) + ' got ' + (r.ok ? [r.perGroup, r.completed, r.contacts] : r.error)); });
const f = (o) => SS.solveAdjust(Object.assign({ mode: 'forward', n: 385, deffType: 'direct', deff: 1, N: '', k: 1, elig: 100, resp: 100, ret: 100 }, o));
ok(f({ resp: 70 }).contacts === 550, '385 at 70% -> 550 (float noise guard), got ' + f({ resp: 70 }).contacts); ok(f({ resp: 50 }).contacts === 770, '385 at 50% -> 770'); ok(f({}).contacts === 385, 'no adjustment');
let r = f({ deffType: 'cluster', m: 10, icc: 0.05 }); near(r.deff, 1.45, 1e-12, 'deff from cluster'); ok(r.perGroup === 559, 'cluster 385*1.45=558.25 -> 559, got ' + r.perGroup);
r = f({ ret: 80, resp: 60, elig: 90 }); ok(r.contacts === Math.ceil(385 / (0.8 * 0.6 * 0.9) - 1e-9), 'combined rates'); near(r.retained, r.contacts * 0.8 * 0.6 * 0.9, 1e-9, 'stage counts');
/* round trip with expected mode: contacts from forward give at least the required completed and a margin within the Mode 01 target */
const m1 = SS.solveProportion({ cl: 95, moe: 5, p: 50, N: 2000, moeType: 'abs' }); const fw = f({ n: SS.solveProportion({ cl: 95, moe: 5, p: 50, N: '', moeType: 'abs' }).n0, deff: 1.5, N: 2000, resp: 60 });
const ex = SS.solveAdjust({ mode: 'expected', deffType: 'direct', deff: 1.5, N: 2000, k: 1, elig: 100, resp: 60, ret: 100, contacts: fw.contacts, cl: 95 }); ok(ex.ok && ex.expected >= fw.completed - 1e-9 && ex.moe <= 0.05 + 1e-9, 'round trip margin ' + (ex.ok ? ex.moe : ex.error));
ok(SS.solveAdjust({ mode: 'expected', deffType: 'direct', deff: 1, N: '', k: 1, elig: 100, resp: 50, ret: 100, contacts: 770, cl: 95 }).expected === 385, 'expected completed');
/* validation */
[[{ n: 0 }, 'n'], [{ n: 'x' }, 'n'], [{ deff: 0 }, 'deff'], [{ deff: 500 }, 'deff'], [{ deffType: 'cluster', m: 0.5, icc: 0.05 }, 'm'], [{ deffType: 'cluster', m: 10, icc: 1.5 }, 'icc'], [{ deffType: 'cluster', m: 10, icc: -0.1 }, 'icc'], [{ N: 0 }, 'N'], [{ N: 12.5 }, 'N'], [{ k: 0 }, 'k'], [{ k: 2.5 }, 'k'],
  [{ resp: 0 }, 'resp'], [{ resp: 120 }, 'resp'], [{ resp: -5 }, 'resp'], [{ elig: 0 }, 'elig'], [{ ret: 'abc' }, 'ret']].forEach((e, i) => { const q = f(e[0]); ok(q.ok === false && q.field === e[1], 'validation ' + i + ' ' + JSON.stringify(q).slice(0, 90)); });
ok(SS.solveAdjust({ mode: 'expected', deffType: 'direct', deff: 1, k: 1, resp: 50, contacts: 0 }).field === 'contacts', 'contacts validation'); ok(SS.solveAdjust({ mode: 'expected', deffType: 'direct', deff: 1, k: 1, resp: 50, contacts: 100, cl: 120 }).field === 'cl', 'cl validation');
ok(f({ resp: 5 }).warnings.some(w => /realistic/.test(w)), 'low yield warning'); ok(f({ N: 100, resp: 50 }).warnings.some(w => /population holds/.test(w)), 'more contacts than population');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
